import assert from 'node:assert/strict';
import { SAAS_MODULES, CUADRE_ENV_ALL_ITEMS } from '../src/constants/modules.constant';
import {
  parseRequestedModules,
  toPersistedModuleCodes,
} from '../src/services/userModuleAssignment';
import { rbacService } from '../src/services/rbac.service';

console.log('--- TEST 1: Catálogo de Módulos (modules.constant.ts) ---');
const saasModuleCodes = SAAS_MODULES.map(m => m.code);
assert.ok(saasModuleCodes.includes('purchases-receipts'), 'SAAS_MODULES debe incluir purchases-receipts');
assert.ok(saasModuleCodes.includes('inventory-entries'), 'SAAS_MODULES debe incluir inventory-entries');

const allItemIds = CUADRE_ENV_ALL_ITEMS.map(i => i.id);
assert.ok(allItemIds.includes('purchases-receipts'), 'CUADRE_ENV_ALL_ITEMS debe incluir purchases-receipts');
assert.ok(allItemIds.includes('inventory-entries'), 'CUADRE_ENV_ALL_ITEMS debe incluir inventory-entries');
console.log('  -> OK: Módulos registrados en el catálogo de menú y módulos asignables del tenant.');

console.log('--- TEST 2: Validación y Persistencia (userModuleAssignment.ts) ---');
// 2a. Validar asignación de módulos individuales
const requested1 = parseRequestedModules(['purchases-receipts', 'inventory-entries']);
assert.deepEqual(requested1, ['purchases-receipts', 'inventory-entries']);

// 2b. Validar que toPersistedModuleCodes preserva de manera individual purchases-receipts e inventory-entries
const persisted1 = toPersistedModuleCodes(['purchases-receipts', 'inventory-entries']);
assert.ok(persisted1.includes('purchases-receipts'), 'Debe persistirse purchases-receipts individualmente');
assert.ok(persisted1.includes('inventory-entries'), 'Debe persistirse inventory-entries individualmente');

// 2c. Validar que un usuario sin purchases-receipts no lo recibe
const persisted2 = toPersistedModuleCodes(['purchases-orders', 'inventory-stock']);
assert.ok(!persisted2.includes('purchases-receipts'), 'No debe tener purchases-receipts si no fue asignado');
assert.ok(!persisted2.includes('inventory-entries'), 'No debe tener inventory-entries si no fue asignado');
console.log('  -> OK: userModuleAssignment permite y persiste individualmente cada submódulo.');

console.log('--- TEST 3: Resolución de Claims y JWT (rbac.service.ts) ---');
// 3a. Usuario con ambos submódulos
const accessBoth = rbacService.resolveUserAccess({
  role: 'Cajero',
  isSuperUser: false,
  AllowedModulesJson: JSON.stringify(['sales', 'purchases-receipts', 'inventory-entries'])
});
assert.ok(accessBoth.allowedModules.includes('purchases-receipts'), 'JWT allowedModules debe contener purchases-receipts');
assert.ok(accessBoth.allowedModules.includes('inventory-entries'), 'JWT allowedModules debe contener inventory-entries');
assert.ok(accessBoth.permissions.includes('purchases-receipts:view'), 'Permisos deben incluir purchases-receipts:view');
assert.ok(accessBoth.permissions.includes('inventory-entries:view'), 'Permisos deben incluir inventory-entries:view');

// 3b. Usuario solo con Compras e Inventario general (SIN submódulos granulares)
const accessGeneralOnly = rbacService.resolveUserAccess({
  role: 'Vendedor',
  isSuperUser: false,
  AllowedModulesJson: JSON.stringify(['purchases', 'inventory'])
});
assert.ok(!accessGeneralOnly.allowedModules.includes('purchases-receipts'), 'No debe tener purchases-receipts');
assert.ok(!accessGeneralOnly.allowedModules.includes('inventory-entries'), 'No debe tener inventory-entries');
assert.ok(!accessGeneralOnly.permissions.includes('purchases-receipts:view'), 'No debe tener permisos de purchases-receipts');
assert.ok(!accessGeneralOnly.permissions.includes('inventory-entries:view'), 'No debe tener permisos de inventory-entries');

// 3c. Usuario SuperAdmin (acceso wildcard total)
const accessSuper = rbacService.resolveUserAccess({
  role: 'SuperAdmin',
  isSuperUser: true,
});
assert.deepEqual(accessSuper.allowedModules, ['*'], 'SuperAdmin debe tener wildcard total');

console.log('  -> OK: Claims y JWT resueltos estrictamente según módulos asignados.');
console.log('================================================================');
console.log('✅ TODOS LOS PUNTOS 1, 2 Y 3 VERIFICADOS Y PASADOS CON ÉXITO.');
console.log('================================================================');
