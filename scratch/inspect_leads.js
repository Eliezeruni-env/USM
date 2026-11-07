const { Pool } = require('../express-api/node_modules/pg');
require('../express-api/node_modules/dotenv').config({ path: 'express-api/.env' });

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });

async function main() {
  const r = await pool.query('SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = \'Leads\' ORDER BY ordinal_position;');
  console.table(r.rows);
  const rows = await pool.query('SELECT * FROM "Leads" LIMIT 5;');
  console.log(`Current leads count in PostgreSQL: ${rows.rows.length}`);
  if (rows.rows.length > 0) console.log(rows.rows[0]);
  await pool.end();
}

main().catch(console.error);

