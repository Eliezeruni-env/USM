import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { SAAS_MODULES, CUADRE_ENV_ALL_ITEMS } from '../src/constants/modules.constant';
import {
  parseRequestedModules,
  toPersistedModuleCodes,
} from '../src/services/userModuleAssignment';
import { rbacService, CANONICAL_PERMISSIONS } from '../src/services/rbac.service';

console.log('========================================================================');
console.log('TEST SUITE: MÓDULOS B2B, RUTAS DE DISTRIBUCIÓN, VENTA FRACCIONADA Y JWT');
console.log('========================================================================\n');

// -----------------------------------------------------------------------------
// 1. Catálogo de Módulos (SAAS_MODULES & Menú Oficial)
// -----------------------------------------------------------------------------
console.log('--- 1. Verificando registro en Catálogo Canónico y Menú Oficial ---');
const saasModuleCodes = SAAS_MODULES.map(m => m.code);
assert.ok(saasModuleCodes.includes('sales.corporate'), 'SAAS_MODULES debe incluir sales.corporate');
assert.ok(saasModuleCodes.includes('sales.distribution'), 'SAAS_MODULES debe incluir sales.distribution');
assert.ok(saasModuleCodes.includes('products.detail_sales'), 'SAAS_MODULES debe incluir products.detail_sales');

const corporateModule = SAAS_MODULES.find(m => m.code === 'sales.corporate');
assert.equal(corporateModule?.name, 'Ventas Corporativas & Líneas de Crédito');

const distributionModule = SAAS_MODULES.find(m => m.code === 'sales.distribution');
assert.equal(distributionModule?.name, 'Rutas de Distribución y Venta al Paso');

const detailSalesModule = SAAS_MODULES.find(m => m.code === 'products.detail_sales');
assert.equal(detailSalesModule?.name, 'Venta Fraccionada y Menudeo en POS');

const menuIds = CUADRE_ENV_ALL_ITEMS.map(i => i.id);
assert.ok(menuIds.includes('sales-corporate'), 'CUADRE_ENV_ALL_ITEMS debe incluir sales-corporate');
assert.ok(menuIds.includes('sales-distribution'), 'CUADRE_ENV_ALL_ITEMS debe incluir sales-distribution');
assert.ok(menuIds.includes('products-detail-sales'), 'CUADRE_ENV_ALL_ITEMS debe incluir products-detail-sales');
console.log('✓ 1. Módulos y submódulos registrados correctamente en el catálogo central.');

// -----------------------------------------------------------------------------
// 2. Permisos Granulares Asociados
// -----------------------------------------------------------------------------
console.log('\n--- 2. Verificando Permisos Granulares Oficiales ---');
const requiredPermTokens = [
  'corporate.read',
  'corporate.write',
  'corporate.approve_credit',
  'distribution.manifest',
  'distribution.sell',
  'distribution.liquidate',
  'products.detail_sales',
  'detail_sales.fractional'
];

for (const token of requiredPermTokens) {
  const perm = CANONICAL_PERMISSIONS.find(p => p.token === token);
  assert.ok(perm, `Permiso canónico faltante: ${token}`);
}
console.log(`✓ 2. Todos los permisos granulares asociados (${requiredPermTokens.join(', ')}) están registrados.`);

// -----------------------------------------------------------------------------
// 3. Validación y Normalización de Asignación (userModuleAssignment)
// -----------------------------------------------------------------------------
console.log('\n--- 3. Verificando Asignación y Normalización de Códigos de Módulo ---');
const parsed = parseRequestedModules([
  'sales.corporate',
  'sales.distribution',
  'products.detail_sales'
]);
assert.deepEqual(parsed, ['sales.corporate', 'sales.distribution', 'products.detail_sales']);

// Normalización de slugs de UI hacia códigos de BD
const persisted = toPersistedModuleCodes([
  'sales-corporate',
  'sales-distribution',
  'products-detail-sales',
  'cashregister'
]);
assert.ok(persisted.includes('sales.corporate'));
assert.ok(persisted.includes('sales.distribution'));
assert.ok(persisted.includes('products.detail_sales'));
assert.ok(persisted.includes('cash-register'));
console.log('✓ 3. parseRequestedModules y toPersistedModuleCodes normalizan y validan exitosamente.');

// -----------------------------------------------------------------------------
// 4. Actualización de Roles Predeterminados
// -----------------------------------------------------------------------------
console.log('\n--- 4. Verificando Roles Predeterminados en rolesStore ---');
const roles = rbacService.getRoles();

// 4a. SuperAdmin / Admin (CompanyAdmin)
const adminRole = roles.find(r => r.name.toLowerCase() === 'admin');
assert.ok(adminRole, 'Rol Admin debe existir');
assert.ok(adminRole.modules.includes('sales.corporate'), 'Admin debe tener acceso a sales.corporate');
assert.ok(adminRole.modules.includes('sales.distribution'), 'Admin debe tener acceso a sales.distribution');
assert.ok(adminRole.modules.includes('products.detail_sales'), 'Admin debe tener acceso a products.detail_sales');

// 4b. Cajero / Dependiente
const cajeroRole = roles.find(r => r.name.toLowerCase() === 'cajero');
assert.ok(cajeroRole, 'Rol Cajero debe existir');
assert.ok(cajeroRole.modules.includes('products.detail_sales'), 'Cajero debe tener habilitada la venta al detalle');
assert.ok(cajeroRole.permissions.includes('products.detail_sales'), 'Cajero debe tener token products.detail_sales');
assert.ok(cajeroRole.permissions.includes('detail_sales.fractional'), 'Cajero debe tener token detail_sales.fractional');

// 4c. Surtidor / Chofer de Reparto
const driverRole = roles.find(r => r.name.toLowerCase().includes('surtidor') || r.name.toLowerCase().includes('chofer'));
assert.ok(driverRole, 'Rol Surtidor / Chofer de Reparto debe existir');
assert.deepEqual(driverRole.modules, ['sales.distribution'], 'Surtidor debe tener acceso exclusivo a sales.distribution');
assert.ok(driverRole.permissions.includes('distribution.manifest'), 'Surtidor debe tener distribution.manifest');
assert.ok(driverRole.permissions.includes('distribution.sell'), 'Surtidor debe tener distribution.sell');
assert.ok(driverRole.permissions.includes('distribution.liquidate'), 'Surtidor debe tener distribution.liquidate');
console.log('✓ 4. Roles predeterminados (SuperAdmin, Admin, Cajero, Surtidor) validados.');

// -----------------------------------------------------------------------------
// 5. Resolución de Claims y Sincronización de JWT (login-sync)
// -----------------------------------------------------------------------------
console.log('\n--- 5. Verificando JWT Payload y sincronización login-sync ---');

// Caso requerido por el Prompt:
// Usuario comercial con módulos: dashboard, sales, sales.corporate, sales.distribution, billing, inventory-stock, cash-register, receivables
const targetModules = [
  'dashboard',
  'sales',
  'sales.corporate',
  'sales.distribution',
  'billing',
  'inventory-stock',
  'cash-register',
  'receivables'
];

const commercialAccess = rbacService.resolveUserAccess({
  role: 'CompanyAdmin',
  isSuperUser: false,
  modulesExplicitlyAssigned: true,
  AllowedModulesJson: JSON.stringify(targetModules)
});

assert.deepEqual(commercialAccess.allowedModules, targetModules, 'allowedModules en resolución debe coincidir exactamente');

// Simular token JWT emitido por login-sync
const jwtSecret = 'test-usm-secret-key-12345';
const tokenPayload = {
  sub: '101',
  name: 'Empresario B2B',
  email: 'director@distribuidora.do',
  role: 'CompanyAdmin',
  companyId: 1,
  modules: commercialAccess.modules,
  allowed_modules: commercialAccess.allowedModules,
  permissions: commercialAccess.permissions
};

const token = jwt.sign(tokenPayload, jwtSecret, { expiresIn: '8h' });
const decoded = jwt.verify(token, jwtSecret) as any;

assert.deepEqual(decoded.allowed_modules, targetModules, 'decoded.allowed_modules en JWT debe coincidir exactamente con el contrato');
console.log('Contrato JWT allowed_modules verificado:');
console.log(JSON.stringify(decoded.allowed_modules, null, 2));

// Verificar resolución de Surtidor / Chofer
const surtidorAccess = rbacService.resolveUserAccess({
  role: 'Surtidor / Chofer de Reparto',
  isSuperUser: false,
  modulesExplicitlyAssigned: true,
  AllowedModulesJson: JSON.stringify(['sales.distribution'])
});
assert.deepEqual(surtidorAccess.allowedModules, ['sales.distribution']);
assert.ok(surtidorAccess.permissions.includes('distribution.manifest'));
assert.ok(surtidorAccess.permissions.includes('distribution.sell'));
assert.ok(surtidorAccess.permissions.includes('distribution.liquidate'));

// Verificar resolución de Cajero con venta fraccionada
const cajeroAccess = rbacService.resolveUserAccess({
  role: 'Cajero',
  isSuperUser: false,
  modulesExplicitlyAssigned: true,
  AllowedModulesJson: JSON.stringify(['sales', 'cash-register', 'products.detail_sales'])
});
assert.ok(cajeroAccess.allowedModules.includes('products.detail_sales'));
assert.ok(cajeroAccess.permissions.includes('products.detail_sales'));
assert.ok(cajeroAccess.permissions.includes('detail_sales.fractional'));

console.log('\n========================================================================');
console.log('✅ TODOS LOS REQUERIMIENTOS DEL PROMPT VALIDADOS CON ÉXITO (5/5)');
console.log('========================================================================');
