const { Pool } = require('../express-api/node_modules/pg');
require('../express-api/node_modules/dotenv').config({ path: 'express-api/.env' });

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });

async function main() {
  const r = await pool.query('SELECT "Id", "FullName", "Email", "CompanyName", "BusinessType", "Status", "CreatedAt" FROM "Leads" ORDER BY "Id" DESC;');
  console.table(r.rows);
  await pool.end();
}

main().catch(console.error);

