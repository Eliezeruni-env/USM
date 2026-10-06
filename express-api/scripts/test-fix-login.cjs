const bcrypt = require('bcryptjs');
const { execSync } = require('child_process');

async function main() {
  const password = 'Password123!';
  // Generar hash bcrypt standard $2a$
  const hash = bcrypt.hashSync(password, 10);
  console.log('Hash completo a guardar:', hash);

  // Escapar comillas para SQL
  const safeHash = hash.replace(/'/g, "''");
  const sql = `SET QUOTED_IDENTIFIER ON; SET ANSI_NULLS ON; UPDATE Users SET PasswordHash = '${safeHash}', Active = 1, IsDeleted = 0 WHERE Email = 'prueba.login@cuadreenv.com';`;

  // Ejecutar vía archivo temporal de SQL para evitar cualquier interferencia de shell
  const fs = require('fs');
  fs.writeFileSync('temp_update.sql', sql, 'utf8');
  execSync('sqlcmd -S "(localdb)\\MSSQLLocalDB" -d "CuadreEnv" -I -i temp_update.sql -b');
  fs.unlinkSync('temp_update.sql');
  console.log('SQL ejecutado correctamente.');

  // Verificar en base de datos
  const check = execSync('sqlcmd -S "(localdb)\\MSSQLLocalDB" -d "CuadreEnv" -I -Q "SELECT Email, PasswordHash FROM Users WHERE Email = \'prueba.login@cuadreenv.com\';"').toString();
  console.log('En BD:', check);

  // Probar login
  const res = await fetch('http://localhost:8080/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'prueba.login@cuadreenv.com', password: password })
  });
  const data = await res.json().catch(() => null);
  console.log('STATUS:', res.status);
  console.log('DATA:', data);
}

main().catch(console.error);
