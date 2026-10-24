// ============================================================================
// db.service.ts - Driver Nativo de Base de Datos con Connection Pooling
// Reemplaza el uso de sqlcmd.exe por conexiones nativas no bloqueantes
// Soporta LocalDB via msnodesqlv8 y SQL Server estándar / Docker via mssql
// ============================================================================

import { config } from '../config/env';
import { logger } from '../utils/logger';

// Pool holder
let poolPromise: Promise<any> | null = null;
let activeDriver: 'msnodesqlv8' | 'mssql' | 'none' = 'none';

async function initPool(): Promise<any> {
  const host = config.db?.host || process.env.SQL_SERVER_HOST || '(localdb)\\MSSQLLocalDB';
  const database = config.db?.database || process.env.SQL_SERVER_DB || 'CuadreEnv';
  const user = config.db?.user || process.env.SQL_SERVER_USER;
  const password = config.db?.password || process.env.SQL_SERVER_PASSWORD;

  const isLocalDb = host.toLowerCase().includes('(localdb)') || host.toLowerCase().includes('mssqllocaldb');

  if (isLocalDb || (!user && process.platform === 'win32')) {
    try {
      // Intentar con msnodesqlv8 (soporta LocalDB y autenticación integrada de Windows)
      const importedV8 = await import('mssql/msnodesqlv8');
      const sqlV8: any = (importedV8 as any).default || importedV8;
      const connectionString = `Driver={ODBC Driver 17 for SQL Server};Server=${host};Database=${database};Trusted_Connection=yes;`;
      
      const pool = await sqlV8.connect({
        connectionString,
        options: {
          enableArithAbort: true,
          encrypt: false,
          trustServerCertificate: true,
        },
        pool: {
          max: 15,
          min: 1,
          idleTimeoutMillis: 30000,
        },
        connectionTimeout: 8000,
        requestTimeout: 15000,
      });

      activeDriver = 'msnodesqlv8';
      logger.info({ host, database, driver: 'msnodesqlv8' }, '[DB] Conexión nativa establecida con SQL Server LocalDB');
      return pool;
    } catch (v8Err: any) {
      logger.warn({ err: v8Err.message }, '[DB] msnodesqlv8 falló o no tiene ODBC 17, probando fallback a driver estándar...');
    }
  }

  // Driver estándar mssql (tedious) para Linux, Docker, Azure SQL o SQL Server con TCP
  const importedStandard = await import('mssql');
  const standardSql: any = (importedStandard as any).default || importedStandard;
  const standardConfig: any = {
    server: host.replace(/^tcp:/, ''),
    database,
    user: user || undefined,
    password: password || undefined,
    options: {
      encrypt: false,
      trustServerCertificate: true,
      enableArithAbort: true,
    },
    pool: {
      max: 15,
      min: 1,
      idleTimeoutMillis: 30000,
    },
    connectionTimeout: 8000,
    requestTimeout: 15000,
  };

  const pool = await standardSql.connect(standardConfig);
  activeDriver = 'mssql';
  logger.info({ host, database, driver: 'mssql' }, '[DB] Conexión nativa establecida con SQL Server estándar');
  return pool;
}

export async function getDbPool(): Promise<any> {
  if (!poolPromise) {
    poolPromise = initPool().catch((err) => {
      logger.error({ err: err.message }, '[DB] Error inicializando pool de SQL Server');
      poolPromise = null;
      throw err;
    });
  }
  return poolPromise;
}

export class DatabaseService {
  getDriver(): string {
    return activeDriver;
  }

  async query<T = any>(sqlQuery: string, params?: Record<string, any>, targetDb?: string): Promise<T[]> {
    try {
      const pool = await getDbPool();
      const request = pool.request();

      if (params) {
        for (const [key, value] of Object.entries(params)) {
          request.input(key, value);
        }
      }

      const defaultDb = config.db?.database || process.env.SQL_SERVER_DB || 'CuadreEnv';
      const isAlreadyTargetDb = !targetDb || targetDb.toLowerCase() === defaultDb.toLowerCase();
      const isCreateBatch = /^\s*(CREATE|ALTER)\s+(TRIGGER|VIEW|PROCEDURE|FUNCTION)\b/i.test(sqlQuery);
      const fullQuery = (targetDb && !isAlreadyTargetDb && !isCreateBatch) ? `USE [${targetDb}];\n${sqlQuery}` : sqlQuery;
      const result = await request.query(fullQuery);
      return (result.recordset || []) as T[];
    } catch (err: any) {
      logger.error({ err: err.message, query: sqlQuery.substring(0, 120) }, '[DB] Error ejecutando consulta SQL');
      throw err;
    }
  }

  async queryOne<T = any>(sqlQuery: string, params?: Record<string, any>, targetDb?: string): Promise<T | null> {
    const rows = await this.query<T>(sqlQuery, params, targetDb);
    return rows.length > 0 ? rows[0] : null;
  }

  async execute(sqlStatement: string, params?: Record<string, any>, targetDb?: string): Promise<number> {
    try {
      const pool = await getDbPool();
      const request = pool.request();

      if (params) {
        for (const [key, value] of Object.entries(params)) {
          request.input(key, value);
        }
      }

      const defaultDb = config.db?.database || process.env.SQL_SERVER_DB || 'CuadreEnv';
      const isAlreadyTargetDb = !targetDb || targetDb.toLowerCase() === defaultDb.toLowerCase();
      const isCreateBatch = /^\s*(CREATE|ALTER)\s+(TRIGGER|VIEW|PROCEDURE|FUNCTION)\b/i.test(sqlStatement);
      const fullStatement = (targetDb && !isAlreadyTargetDb && !isCreateBatch) ? `USE [${targetDb}];\n${sqlStatement}` : sqlStatement;
      const result = await request.query(fullStatement);
      return result.rowsAffected ? result.rowsAffected[0] : 0;
    } catch (err: any) {
      logger.error({ err: err.message, stmt: sqlStatement.substring(0, 120) }, '[DB] Error ejecutando sentencia SQL');
      throw err;
    }
  }

  async close(): Promise<void> {
    if (poolPromise) {
      const pool = await poolPromise;
      await pool.close();
      poolPromise = null;
      activeDriver = 'none';
      logger.info('[DB] Pool de SQL Server cerrado');
    }
  }
}

export const dbService = new DatabaseService();
