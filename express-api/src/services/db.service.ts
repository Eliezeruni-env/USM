import { Pool } from 'pg';
import { config } from '../config/env';
import { logger } from '../utils/logger';

// Pool holder
let poolPromise: Promise<Pool> | null = null;

async function initPool(): Promise<Pool> {
  const connectionString = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
  
  if (connectionString && connectionString.startsWith('postgres')) {
    logger.info('[DB] Inicializando conexion a PostgreSQL (Supabase)...');
    const pool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000
    });

    // Test connection
    const client = await pool.connect();
    try {
      const res = await client.query('SELECT version();');
      logger.info({ version: res.rows[0]?.version }, '[DB] Conexion exitosa a PostgreSQL');
    } finally {
      client.release();
    }

    return pool;
  }

  // Fallback si no hay Postgres configurado
  throw new Error('[DB] DATABASE_URL no configurada para PostgreSQL.');
}

export async function getDbPool(): Promise<Pool> {
  if (!poolPromise) {
    poolPromise = initPool().catch((err) => {
      logger.error({ err: err.message }, '[DB] Error inicializando pool de PostgreSQL');
      poolPromise = null;
      throw err;
    });
  }
  return poolPromise;
}

/**
 * Traduce consultas genericas estilo T-SQL a PostgreSQL
 * Convierte parametros nombrados @param a numerados $1, $2...
 * Normaliza nombres entre corchetes [Users] a comillas dobles "Users"
 */
function translateQuery(sql: string, params?: Record<string, any>): { text: string; values: any[] } {
  // 0. Proteger literales de cadena ('...') para evitar que reemplazos de palabras clave modifiquen contenidos JSON o texto
  const stringLiterals: string[] = [];
  let text = sql.replace(/'(?:''|[^'])*'/g, (match) => {
    stringLiterals.push(match);
    return `__SQL_STR_LITERAL_${stringLiterals.length - 1}__`;
  });

  // 1. Remover referencias al esquema dbo. (dbo.Tabla o dbo.[Tabla])
  text = text.replace(/\bdbo\./gi, '');

  // 2. Reemplazar corchetes [col] por "col"
  text = text.replace(/\[([a-zA-Z0-9_]+)\]/g, '"$1"');

  // 3. Tablas conocidas de CuadreEnv que requieren comillas dobles en PostgreSQL (case-sensitive)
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

  // 3.5. Columnas comunes con alias (ej: c.Id, u.CompanyId) que requieren comillas dobles en PostgreSQL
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

  // 4. Reemplazar funciones comunes de SQL Server
  text = text.replace(/\bGETDATE\(\)/gi, 'CURRENT_TIMESTAMP');
  text = text.replace(/\bGETUTCDATE\(\)/gi, 'CURRENT_TIMESTAMP');
  text = text.replace(/\bSYSUTCDATETIME\(\)/gi, 'CURRENT_TIMESTAMP');
  text = text.replace(/\bISNULL\(/gi, 'COALESCE(');
  text = text.replace(/\bTOP\s+(\d+)\b/gi, ''); // Se maneja con LIMIT si aplica

  // 5. Remover USE [Database];
  text = text.replace(/USE\s+["']?[a-zA-Z0-9_]+["']?;\s*/gi, '');

  // 6. Normalizar comparaciones booleanas T-SQL (= 0 / = 1) para IsDeleted y Active
  text = text.replace(/([a-zA-Z0-9_.]*)"?IsDeleted"?\s*=\s*0\b/gi, '($1"IsDeleted" = false OR $1"IsDeleted" IS NULL)');
  text = text.replace(/([a-zA-Z0-9_.]*)"?IsDeleted"?\s*=\s*1\b/gi, '$1"IsDeleted" = true');
  text = text.replace(/([a-zA-Z0-9_.]*)"?Active"?\s*=\s*1\b/gi, '$1"Active" = true');
  text = text.replace(/([a-zA-Z0-9_.]*)"?Active"?\s*=\s*0\b/gi, '($1"Active" = false OR $1"Active" IS NULL)');

  // 7. Restaurar los literales de cadena protegidos
  text = text.replace(/__SQL_STR_LITERAL_(\d+)__/g, (_, idx) => stringLiterals[Number(idx)]);

  const values: any[] = [];
  if (params && Object.keys(params).length > 0) {
    let index = 1;
    for (const [key, val] of Object.entries(params)) {
      const regex = new RegExp(`@${key}\\b`, 'g');
      if (regex.test(text)) {
        text = text.replace(regex, `$${index}`);
        values.push(val);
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

  async query<T = any>(sqlQuery: string, params?: Record<string, any>, _targetDb?: string): Promise<T[]> {
    try {
      const pool = await getDbPool();
      const { text, values } = translateQuery(sqlQuery, params);
      const result = await pool.query(text, values);
      return (result.rows || []) as T[];
    } catch (err: any) {
      logger.error({ err: err.message, query: sqlQuery.substring(0, 120) }, '[DB] Error ejecutando consulta SQL');
      throw err;
    }
  }

  async queryOne<T = any>(sqlQuery: string, params?: Record<string, any>, targetDb?: string): Promise<T | null> {
    const rows = await this.query<T>(sqlQuery, params, targetDb);
    return rows.length > 0 ? rows[0] : null;
  }

  async execute(sqlStatement: string, params?: Record<string, any>, _targetDb?: string): Promise<number> {
    try {
      const pool = await getDbPool();
      const { text, values } = translateQuery(sqlStatement, params);
      const result = await pool.query(text, values);
      return result.rowCount ?? 0;
    } catch (err: any) {
      logger.error({ err: err.message, stmt: sqlStatement.substring(0, 120) }, '[DB] Error ejecutando sentencia SQL');
      throw err;
    }
  }

  async close(): Promise<void> {
    if (poolPromise) {
      const pool = await poolPromise;
      await pool.end();
      poolPromise = null;
      logger.info('[DB] Pool de PostgreSQL cerrado');
    }
  }
}

export const dbService = new DatabaseService();
