const { dotnetProxy } = require('../dist/services/dotnetProxy.service');
const { rbacService } = require('../dist/services/rbac.service');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

async function testUserLifecycle() {
  console.log('--- TEST A: Crear Usuario en USM para el SaaS ---');
  const tempPassword = 'TempPassword2026!';
  const newUser = await dotnetProxy.createUser({
    companyId: 1,
    fullName: 'Ana Cajera Noche',
    email: 'ana.cajera@cuadreenv.com',
    role: 'Cajero Turno Noche',
    phone: '809-555-0199',
    temporaryPassword: tempPassword
  });

  console.log(`Usuario creado con éxito: ID=${newUser.id}, Email=${newUser.email}, Rol=${newUser.role}`);
  console.log(`Password Hash almacenado presente: ${Boolean(newUser.passwordHash)}`);

  console.log('\n--- TEST B: Autenticación / Inicio de Sesión del Usuario Creado ---');
  // Simular la verificación que hace auth.controller.ts en login()
  const isMatch = bcrypt.compareSync(tempPassword, newUser.passwordHash);
  console.log(`Verificación de contraseña temporal con bcrypt: ${isMatch ? 'EXITOSA' : 'FALLIDA'}`);
  if (!isMatch) {
    throw new Error('La contraseña temporal no coincide con el hash generado en createUser');
  }

  // Generar JWT con RBAC claims
  const access = rbacService.resolveUserAccess({
    role: newUser.role,
    companyId: newUser.companyId
  });

  const tokenPayload = {
    sub: String(newUser.id),
    email: newUser.email,
    name: newUser.fullName,
    companyId: newUser.companyId,
    role: newUser.role,
    modules: access.modules,
    allowed_modules: access.modules,
    allowedModules: access.modules,
    permissions: access.permissions,
    Permissions: access.permissions
  };

  const token = jwt.sign(tokenPayload, 'test-secret', { expiresIn: '8h' });
  const decoded = jwt.decode(token);
  console.log('Token JWT generado para SaaS:');
  console.log('- Role:', decoded.role);
  console.log('- Modules permitidos:', decoded.modules);
  console.log('- Permisos:', decoded.permissions);

  console.log('\n--- TEST C: Listar Administradores del SaaS ---');
  const admins = await dotnetProxy.getAdminUsers(1);
  console.log(`Total administradores encontrados para Tenant #1: ${admins.length}`);
  admins.forEach(a => console.log(`  - [ID: ${a.id}] ${a.fullName} (${a.email}) - Rol: ${a.role}`));

  if (admins.length === 0) {
    throw new Error('No se encontraron administradores para la empresa');
  }

  console.log('\n✅ FLUJO DE CREACIÓN, LOGIN Y CONSULTA DE ADMINS COMPLETADO CON ÉXITO');
}

testUserLifecycle().catch(err => {
  console.error('❌ Error en test:', err);
  process.exit(1);
});
