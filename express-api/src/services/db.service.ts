import { Pool } from 'pg';
import { logger } from '../utils/logger';

let postgresPoolPromise: Promise<Pool> | null = null;

async function initPostgresPool(): Promise<Pool> {
  const connectionString = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
  if (!connectionString || !connectionString.startsWith('postgres')) {
    throw new Error('[DB] DATABASE_URL no configurada para PostgreSQL.');
  }

  logger.info('[DB] Inicializando conexión a PostgreSQL...');
  const isLocal = /localhost|127\.0\.0\.1/i.test(connectionString);
  const pool = new Pool({
    connectionString,
    ssl: process.env.PGSSL === 'disable' || isLocal
      ? false
      : { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== 'false' },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });

  pool.on('error', (err) => {
    logger.error({ err: err.message }, '[DB] Error inesperado en cliente inactivo del pool PostgreSQL');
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

function translateQuery(sqlQuery: string, params?: Record<string, any>): { text: string; values: any[] } {
  const stringLiterals: string[] = [];
  let text = sqlQuery.replace(/'(?:''|[^'])*'/g, (match) => {
    stringLiterals.push(match);
    return `__SQL_STR_LITERAL_${stringLiterals.length - 1}__`;
  });

  text = text.replace(/\bdbo\./gi, '');
  text = text.replace(/\[([a-zA-Z0-9_]+)\]/g, '"$1"');

  const KNOWN_TABLES = [
    'Users', 'Companies', 'UserCompanies', 'Roles', 'Permissions', 'RolePermissions',
    'Categories', 'Products', 'CashRegisters', 'CashSessions', 'CashMovements',
    'Customers', 'Suppliers', 'Sales', 'SaleDetails', 'Payments', 'FiscalSequences',
    'InvoiceSequences', 'AuditLogs', 'Warehouses', 'Inventories', 'TenantSettings',
    'CompanySettings', 'CompanyModules', 'CompanyProjects', 'SubscriptionPlans', 'Taxpayers'
  ];

  for (const table of KNOWN_TABLES) {
    const tableRegex = new RegExp(`(?<!["a-zA-Z0-9_])\\b${table}\\b(?!["a-zA-Z0-9_])`, 'gi');
    text = text.replace(tableRegex, `"${table}"`);
  }

  const KNOWN_COLUMNS = [
    'Id', 'Name', 'Email', 'FirstName', 'LastName', 'CompanyId', 'UserId', 'Role',
    'Active', 'IsDeleted', 'CreationDate', 'ModificationDate', 'CreateBy', 'ModifiedBy',
    'PasswordHash', 'UserName', 'PhoneNumber', 'Identification', 'BirthDate', 'Gender',
    'AllowedModulesJson', 'IsSuperUser', 'PlanName', 'PlanPrice', 'MaxEmployees',
    'MaxTerminals', 'ExpirationDate', 'Rnc', 'Address', 'Phone', 'City', 'Country',
    'OperatingLocation', 'IpAddress', 'Latitude', 'Longitude', 'LastLoginAt', 'LastLoginIp',
    'CanAccessMobilePOS', 'CanChangeThemeAndLanguage', 'CanConfigureFiscalReceipt', 'CanOpenCashDrawer'
  ];

  for (const col of KNOWN_COLUMNS) {
    const aliasColRegex = new RegExp(`(\\b[a-zA-Z0-9_]+)\\.${col}\\b(?!")`, 'g');
    text = text.replace(aliasColRegex, `$1."${col}"`);
  }

  text = text.replace(/\bGETDATE\(\)/gi, 'CURRENT_TIMESTAMP');
  text = text.replace(/\bGETUTCDATE\(\)/gi, 'CURRENT_TIMESTAMP');
  text = text.replace(/\bSYSUTCDATETIME\(\)/gi, 'CURRENT_TIMESTAMP');
  text = text.replace(/\bISNULL\(/gi, 'COALESCE(');
  // Convertir TOP N en subqueries (SELECT TOP N ... ) -> (SELECT ... LIMIT N)
  text = text.replace(
    /\(\s*SELECT\s+(DISTINCT\s+)?TOP\s+(\d+)\b([^()]*)\)/gi,
    (_m, distinctPart, n, rest) => `(SELECT ${distinctPart || ''}${rest.trim()} LIMIT ${n})`
  );

  // Solo aplicar LIMIT N al final si TOP N pertenece al SELECT principal externo
  let topLimit: string | null = null;
  text = text.replace(/^\s*SELECT\s+(DISTINCT\s+)?TOP\s+(\d+)\b/i, (_m, distinctPart, n) => {
    topLimit = n;
    return `SELECT ${distinctPart || ''}`.trimEnd();
  });
  // Limpiar cualquier TOP N residual en subqueries anidadas complejas
  text = text.replace(/\bTOP\s+(\d+)\b/gi, '');
  text = text.replace(/USE\s+["']?[a-zA-Z0-9_]+["']?;\s*/gi, '');

  text = text.replace(/([a-zA-Z0-9_.]*)"?IsDeleted"?\s*=\s*0\b/gi, '($1"IsDeleted" = false OR $1"IsDeleted" IS NULL)');
  text = text.replace(/([a-zA-Z0-9_.]*)"?IsDeleted"?\s*=\s*1\b/gi, '$1"IsDeleted" = true');
  text = text.replace(/([a-zA-Z0-9_.]*)"?Active"?\s*=\s*1\b/gi, '$1"Active" = true');
  text = text.replace(/([a-zA-Z0-9_.]*)"?Active"?\s*=\s*0\b/gi, '($1"Active" = false OR $1"Active" IS NULL)');

  text = text.replace(/__SQL_STR_LITERAL_(\d+)__/g, (_match, idx) => stringLiterals[Number(idx)]);

  if (topLimit && !/\bLIMIT\s+\d+\b/i.test(text)) {
    text = text.replace(/;\s*$/, '') + ` LIMIT ${topLimit}`;
  }

  const values: any[] = [];
  if (params && Object.keys(params).length > 0) {
    let index = 1;
    for (const [rawKey, val] of Object.entries(params)) {
      const key = rawKey.replace(/^@/, '');
      const regex = new RegExp(`@${key}\\b`, 'g');
      if (regex.test(text)) {
        text = text.replace(regex, `$${index}`);
        values.push(val === undefined ? null : val);
        index++;
      }
    }
  }

  return { text, values };
}

export class DatabaseService {
  getDriver(): string {
    return 'postgres';
  }

  async query<T = any>(
    sqlQuery: string,
    params?: Record<string, any>,
    _targetDb?: string
  ): Promise<T[]> {
    try {
      const pool = await getDbPool();
      const { text, values } = translateQuery(sqlQuery, params);
      const result = await pool.query(text, values);
      return (result.rows || []) as T[];
    } catch (error: any) {
      logger.error(
        { err: error.message, query: sqlQuery.substring(0, 120) },
        '[DB] Error ejecutando consulta PostgreSQL'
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
    _targetDb?: string
  ): Promise<number> {
    try {
      const pool = await getDbPool();
      const { text, values } = translateQuery(sqlStatement, params);
      const result = await pool.query(text, values);
      return result.rowCount ?? 0;
    } catch (error: any) {
      logger.error(
        { err: error.message, stmt: sqlStatement.substring(0, 120) },
        '[DB] Error ejecutando sentencia PostgreSQL'
      );
      throw error;
    }
  }

  async close(): Promise<void> {
    if (postgresPoolPromise) {
      const pool = await postgresPoolPromise;
      await pool.end();
      postgresPoolPromise = null;
      logger.info('[DB] Pool de PostgreSQL cerrado');
    }
  }
}

export const dbService = new DatabaseService();
