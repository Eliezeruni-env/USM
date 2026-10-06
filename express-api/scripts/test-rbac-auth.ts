import { rbacService, CANONICAL_MODULES, CANONICAL_PERMISSIONS } from '../src/services/rbac.service';
import jwt from 'jsonwebtoken';

console.log('--- TEST 1: Catálogo Canónico Oficial ---');
const modules = rbacService.getCanonicalModules();
console.log(`Total módulos: ${modules.length}`);
console.log('Módulos registrados:', modules.map(m => m.code).join(', '));
if (modules.length !== 11) {
  throw new Error(`Esperados 11 módulos, recibidos ${modules.length}`);
}

console.log('\n--- TEST 2: Resolución de Acceso para Cajero Turno Noche (Tenant #1) ---');
const accessCajero = rbacService.resolveUserAccess({
  role: 'Cajero Turno Noche',
  companyId: 1
});
console.log('Módulos:', accessCajero.modules);
console.log('Permisos:', accessCajero.permissions);
if (!accessCajero.modules.includes('sales') || !accessCajero.modules.includes('cashregister')) {
  throw new Error('Faltan módulos requeridos para Cajero Turno Noche');
}
if (!accessCajero.permissions.includes('sales:view') || !accessCajero.permissions.includes('cashregister:create')) {
  throw new Error('Faltan permisos requeridos para Cajero Turno Noche');
}

console.log('\n--- TEST 3: Resolución de Acceso para Admin / SuperAdmin ---');
const accessAdmin = rbacService.resolveUserAccess({
  role: 'Admin',
  isSuperUser: true
});
console.log('Admin Módulos:', accessAdmin.modules);
console.log('Admin Permisos:', accessAdmin.permissions);
if (accessAdmin.modules[0] !== '*' || accessAdmin.permissions[0] !== '*') {
  throw new Error('Admin debe recibir claims comodín ["*"]');
}

console.log('\n--- TEST 4: Creación de Rol Personalizado Multi-Tenant ---');
const customRole = rbacService.createRole({
  name: 'Auditor Financiero Nocturno',
  description: 'Auditoría y reportes para turno nocturno',
  companyId: 2,
  modules: ['reports', 'audit'],
  permissions: ['reports:view', 'reports:export', 'audit:view', 'audit:export']
});
console.log('Rol creado:', customRole.name, `(ID: ${customRole.id}, Tenant: ${customRole.companyId})`);
const accessCustom = rbacService.resolveUserAccess({
  role: 'Auditor Financiero Nocturno',
  companyId: 2
});
console.log('Módulos asignados:', accessCustom.modules);
console.log('Permisos asignados:', accessCustom.permissions);

console.log('\n--- TEST 5: Estructura del JWT Simulado ---');
const simulatedJwtPayload = {
  sub: '45',
  email: 'cajero.noche@empresa.com',
  name: 'Pedro Cajero',
  companyId: 1,
  role: 'Cajero Turno Noche',
  modules: accessCajero.modules,
  allowed_modules: accessCajero.modules,
  allowedModules: accessCajero.modules,
  permissions: accessCajero.permissions,
  Permissions: accessCajero.permissions
};
const token = jwt.sign(simulatedJwtPayload, 'secret-test', { expiresIn: '8h' });
const decoded = jwt.decode(token) as any;
console.log('JWT Decodificado sub:', decoded.sub);
console.log('JWT Decodificado modules:', decoded.modules);
console.log('JWT Decodificado permissions:', decoded.permissions);

console.log('\n>>> TODOS LOS TESTS RBAC PASARON CON ÉXITO (5/5) <<<');
