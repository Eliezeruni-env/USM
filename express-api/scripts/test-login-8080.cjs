const bcrypt = require('bcryptjs');
const { execSync } = require('child_process');

async function main() {
  const password = 'Password123!';
  const hash = bcrypt.hashSync(password, 11);
  console.log('Hash generado con bcrypt (cost 11):', hash);

  // Insertar/actualizar en la base de datos CuadreEnv
  const sql = `SET QUOTED_IDENTIFIER ON; SET ANSI_NULLS ON; 
IF NOT EXISTS (SELECT 1 FROM Users WHERE Email = 'prueba.login@cuadreenv.com')
BEGIN
  INSERT INTO Users (FirstName, LastName, Identification, Gender, Email, PasswordHash, PhoneNumber, BirthDate, UserName, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy, CompanyId, Role, IsSuperUser) 
  VALUES (N'Prueba', N'Login', N'001-0000000-0', 'M', N'prueba.login@cuadreenv.com', '${hash}', N'809-555-0000', '1990-01-01', N'prueba.login@cuadreenv.com', GETDATE(), 1, 0, N'admin@cuadre.com', N'admin@cuadre.com', 1, N'Cajero', 0);
END
ELSE
BEGIN
  UPDATE Users SET PasswordHash = '${hash}', Active = 1, IsDeleted = 0 WHERE Email = 'prueba.login@cuadreenv.com';
END`;

  execSync(`sqlcmd -S "(localdb)\\MSSQLLocalDB" -d "CuadreEnv" -I -Q "${sql}" -b`);
  console.log('Usuario insertado/actualizado en base de datos CuadreEnv!');

  // Intentar login en http://localhost:8080/v1/auth/login
  const res = await fetch('http://localhost:8080/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'prueba.login@cuadreenv.com', password: password })
  });
  const data = await res.json().catch(() => null);
  console.log('\n=============================================');
  console.log('LOGIN RESULT: Status', res.status);
  console.log('DATA:', data);
  console.log('=============================================\n');
}

main().catch(console.error);
