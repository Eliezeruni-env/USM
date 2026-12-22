import dotenv from 'dotenv';
import path from 'path';

// Load .env: local directory first, then express-api root, then monorepo root fallback
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

const jwtSecret = process.env.JWT_SECRET || process.env.DOTNET_JWT_KEY || (isProd ? '' : 'dev-local-key-please-change-in-production-32chars!');
const refreshSecret = process.env.REFRESH_SECRET || (isProd ? '' : 'cuadreenv_refresh_token_super_secret_key_2026_dev_32chars!');
const userManagementPassword = process.env.USER_MANAGEMENT_PASSWORD || (isProd ? '' : 'admin123');
const jwtIssuer = process.env.JWT_ISSUER || process.env.DOTNET_JWT_ISSUER || 'onion-api';
const jwtAudience = process.env.JWT_AUDIENCE || process.env.DOTNET_JWT_AUDIENCE || 'onion-api-audience';

if (isProd) {
  if (!jwtSecret || jwtSecret.length < 32 || jwtSecret.includes('dev')) {
    console.error('[FATAL SECURITY ERROR] En producción, JWT_SECRET es obligatorio, debe tener >= 32 caracteres y no contener palabras de prueba.');
    process.exit(1);
  }
  if (!refreshSecret || refreshSecret.length < 32 || refreshSecret.includes('dev')) {
    console.error('[FATAL SECURITY ERROR] En producción, REFRESH_SECRET es obligatorio, debe tener >= 32 caracteres y no contener palabras de prueba.');
    process.exit(1);
  }
  if (!userManagementPassword || userManagementPassword.length < 12) {
    console.error('[FATAL SECURITY ERROR] En producción, USER_MANAGEMENT_PASSWORD es obligatorio y debe tener al menos 12 caracteres.');
    process.exit(1);
  }
}

export const config = {
  port: Number(process.env.PORT) || 3000,
  corsOrigin: process.env.CORS_ORIGIN || '',
  nodeEnv,
  jwtSecret,
  refreshSecret,
  jwtIssuer,
  jwtAudience,
  saasEntitlementsApiKey: process.env.SAAS_ENTITLEMENTS_API_KEY || '',
  userManagementEmail: process.env.USER_MANAGEMENT_EMAIL || 'admin@cuadre.com',
  userManagementPassword,
  dotnetApiUrl: process.env.DOTNET_API_URL || 'http://localhost:52510',
  useDotnetApi: process.env.USE_DOTNET_API !== 'false',
  db: {
    host: process.env.SQL_SERVER_HOST || '(localdb)\\MSSQLLocalDB',
    database: process.env.SQL_SERVER_DB || 'CuadreEnv',
    user: process.env.SQL_SERVER_USER || '',
    password: process.env.SQL_SERVER_PASSWORD || ''
  },
  smtp: {
    user: process.env.SMTP_USER || '',
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    enableSsl: process.env.SMTP_ENABLE_SSL === 'true',
    password: process.env.SMTP_PASSWORD || ''
  }
};
