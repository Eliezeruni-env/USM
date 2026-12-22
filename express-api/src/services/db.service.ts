import sql, { ConnectionPool } from 'mssql';
import { Pool } from 'pg';
import { config } from '../config/env';
import { logger } from '../utils/logger';

const sqlPools = new Map<string, Promise<ConnectionPool>>();
let postgresPoolPromise: Promise<Pool> | null = null;

async function initSqlPool(database: string): Promise<ConnectionPool> {
  const isLocalDb = process.platform === 'win32' && /localdb/i.test(config.db.host);
  const hostParts = config.db.host.match(/^(.+),(\d+)$/);
  const client = isLocalDb ? require('mssql/msnodesqlv8') : sql;
  const pool = new client.ConnectionPool({
    server: hostParts ? hostParts[1] : config.db.host,
    ...(hostParts ? { port: Number(hostParts[2]) } : {}),
    database,
    ...(isLocalDb
      ? {}
      : {
          user: config.db.user || undefined,
          password: config.db.password || undefined
        }),
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000
    },
    connectionTimeout: 10000,
    requestTimeout: 30000,
    options: {
      ...(isLocalDb ? { trustedConnection: true } : {}),
      encrypt: process.env.SQL_SERVER_ENCRYPT === 'true',
      trustServerCertificate: process.env.SQL_SERVER_TRUST_SERVER_CERTIFICATE !== 'false'
    }
  }) as ConnectionPool;

  try {
    await pool.connect();
    await pool.request().query('SELECT 1 AS connected');
    logger.info({ host: config.db.host, database }, '[DB] Conexión exitosa a SQL Server');
    return pool;
  } catch (error) {
    await pool.close().catch(() => undefined);
    throw error;
  }
}

async function getSqlServerPool(targetDb?: string): Promise<ConnectionPool> {
  const database = targetDb?.trim() || config.db.database;
  const existing = sqlPools.get(database);
  if (existing) return existing;

  const poolPromise = initSqlPool(database).catch((error: any) => {
    sqlPools.delete(database);
    logger.error(
      { err: error.message, host: config.db.host, database },
      '[DB] Error inicializando pool de SQL Server'
    );
    throw error;
  });
  sqlPools.set(database, poolPromise);
  return poolPromise;
}

async function initPostgresPool(): Promise<Pool> {
  const connectionString = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
  if (!connectionString || !connectionString.startsWith('postgres')) {
    throw new Error('[DB] DATABASE_URL no configurada para PostgreSQL (base de datos de prospectos).');
  }

  logger.info('[DB] Inicializando conexión PostgreSQL para prospectos...');
  const pool = new Pool({
    connectionString,
    ssl: process.env.PGSSL === 'disable'
      ? false
      : { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== 'false' },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });

  const client = await pool.connect();
  try {
    const result = await client.query('SELECT version();');
    logger.info({ version: result.rows[0]?.version }, '[DB] Conexión exitosa a PostgreSQL');
  } finally {
    client.release();
  }

  return pool;
}

/**
 * PostgreSQL pool reserved for the Leads workflow; CuadreEnv business data
 * is queried through the SQL Server-backed DatabaseService below.
 */
export async function getDbPool(): Promise<Pool> {
  if (!postgresPoolPromise) {
    postgresPoolPromise = initPostgresPool().catch((error: any) => {
      logger.error({ err: error.message }, '[DB] Error inicializando pool de PostgreSQL');
      postgresPoolPromise = null;
      throw error;
    });
  }
  return postgresPoolPromise;
}

function normalizeSqlServerBooleans(query: string): string {
  const stringLiterals: string[] = [];
  const protectedQuery = query.replace(/'(?:''|[^'])*'/g, (literal) => {
    stringLiterals.push(literal);
    return `__SQL_LITERAL_${stringLiterals.length - 1}__`;
  });

  return protectedQuery
    .replace(/\btrue\b/gi, '1')
    .replace(/\bfalse\b/gi, '0')
    .replace(/__SQL_LITERAL_(\d+)__/g, (_match, index) => stringLiterals[Number(index)]);
}

export class DatabaseService {
  getDriver(): string {
    return 'mssql';
  }

  async query<T = any>(
    sqlQuery: string,
    params?: Record<string, any>,
    targetDb?: string
  ): Promise<T[]> {
    try {
      const pool = await getSqlServerPool(targetDb);
      const request = pool.request();
      for (const [name, value] of Object.entries(params || {})) {
        const parameterName = name.replace(/^@/, '');
        if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(parameterName)) {
          throw new Error(`Nombre de parámetro SQL inválido: ${name}`);
        }
        request.input(parameterName, value === undefined ? null : value);
      }

      const result = await request.query<T>(normalizeSqlServerBooleans(sqlQuery));
      return result.recordset || [];
    } catch (error: any) {
      logger.error(
        { err: error.message, query: sqlQuery.substring(0, 120), targetDb },
        '[DB] Error ejecutando consulta SQL Server'
      );
      throw error;
    }
  }

  async queryMany<T = any>(
    sqlQuery: string,
    params?: Record<string, any>,
    targetDb?: string
  ): Promise<T[]> {
    return this.query<T>(sqlQuery, params, targetDb);
  }

  async queryOne<T = any>(
    sqlQuery: string,
    params?: Record<string, any>,
    targetDb?: string
  ): Promise<T | null> {
    const rows = await this.query<T>(sqlQuery, params, targetDb);
    return rows.length > 0 ? rows[0] : null;
  }

  async execute(
    sqlStatement: string,
    params?: Record<string, any>,
    targetDb?: string
  ): Promise<number> {
    try {
      const pool = await getSqlServerPool(targetDb);
      const request = pool.request();
      for (const [name, value] of Object.entries(params || {})) {
        const parameterName = name.replace(/^@/, '');
        if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(parameterName)) {
          throw new Error(`Nombre de parámetro SQL inválido: ${name}`);
        }
        request.input(parameterName, value === undefined ? null : value);
      }

      const result = await request.query(normalizeSqlServerBooleans(sqlStatement));
      return result.rowsAffected.reduce((total, affected) => total + affected, 0);
    } catch (error: any) {
      logger.error(
        { err: error.message, stmt: sqlStatement.substring(0, 120), targetDb },
        '[DB] Error ejecutando sentencia SQL Server'
      );
      throw error;
    }
  }

  async close(): Promise<void> {
    const sqlPoolPromises = Array.from(sqlPools.values());
    const closeSqlPools = sqlPoolPromises.map(async (poolPromise) => {
      const pool = await poolPromise;
      await pool.close();
    });
    const closePostgres = postgresPoolPromise
      ? postgresPoolPromise.then((pool) => pool.end())
      : Promise.resolve();

    await Promise.all([...closeSqlPools, closePostgres]);
    sqlPools.clear();
    postgresPoolPromise = null;
    logger.info('[DB] Pools de SQL Server y PostgreSQL cerrados');
  }
}

export const dbService = new DatabaseService();
