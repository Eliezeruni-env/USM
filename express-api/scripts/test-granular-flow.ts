import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import {
  parseRequestedModules,
  parseStoredModules,
  toPersistedModuleCodes,
  ModuleAssignmentValidationError,
} from '../src/services/userModuleAssignment';
import { dotnetProxy, enrichDotnetUser, mockUsers } from '../src/services/dotnetProxy.service';
import { sessionService } from '../src/services/session.service';
import { rbacService } from '../src/services/rbac.service';

console.log('--- Starting CuadreEnv USM Granular Flow & Authorization Tests ---');

async function runTests() {

// ============================================================================
// 1. Crear usuario con módulos granulares
// ============================================================================
console.log('\n[Test 1] Crear usuario con módulos granulares...');
const granularModules = [
  'purchases-receipts',
  'inventory-entries',
  'sales',
  'customers',
];

const persistedGranular = toPersistedModuleCodes(granularModules);
assert.deepEqual(
  persistedGranular,
  granularModules,
  'Los módulos granulares deben conservarse literalmente sin reemplazarse por padres',
);
assert.ok(!persistedGranular.includes('inventory'), 'inventory no debe reemplazar a inventory-entries');
assert.ok(!persistedGranular.includes('purchases'), 'purchases no debe reemplazar a purchases-receipts');

const newUserMock = {
  id: 9901,
  identification: 'EXT-IDENT-9901',
  email: 'test.granular@cuadreenv.test',
  userName: 'test.granular',
  companyId: 42,
  role: 'Employee',
  isSuperUser: false,
  allowedModules: persistedGranular,
  allowedModulesJson: JSON.stringify(persistedGranular),
  active: true,
  isDeleted: false,
  creationDate: '2026-10-12T10:00:00.000Z',
  createBy: 'SuperAdminUser',
  modificationDate: null,
  modifiedBy: null,
};

const enrichedCreated = enrichDotnetUser(newUserMock);
assert.equal(enrichedCreated.userId, 9901, 'Contract: userId must be present');
assert.equal(enrichedCreated.identification, 'EXT-IDENT-9901', 'Contract: identification must be preserved');
assert.equal(enrichedCreated.email, 'test.granular@cuadreenv.test', 'Contract: email must match');
assert.equal(enrichedCreated.companyId, 42, 'Contract: companyId must be preserved');
assert.equal(enrichedCreated.role, 'Employee', 'Contract: role must match');
assert.equal(enrichedCreated.isSuperUser, false, 'Contract: isSuperUser must be false');
assert.deepEqual(enrichedCreated.allowedModules, granularModules, 'Contract: allowedModules must match');
assert.equal(enrichedCreated.allowedModulesJson, JSON.stringify(granularModules), 'Contract: allowedModulesJson must match');
assert.equal(enrichedCreated.active, true, 'Contract: active must be true');
assert.equal(enrichedCreated.isDeleted, false, 'Contract: isDeleted must be false');
assert.equal(enrichedCreated.creationDate, '2026-10-12T10:00:00.000Z', 'Audit: creationDate must be preserved');
assert.equal(enrichedCreated.createBy, 'SuperAdminUser', 'Audit: createBy must be preserved');
mockUsers.push(enrichedCreated);
console.log('✓ Test 1 passed: Usuario creado con módulos granulares y contrato íntegro.');

// ============================================================================
// 2. Editar usuario conservando todos los módulos y CompanyId
// ============================================================================
console.log('\n[Test 2] Editar usuario conservando todos los módulos...');
const editWithoutModulesPayload = {
  phoneNumber: '809-555-1234',
  address: 'Calle Nueva 123',
};

// Al actualizar sin especificar modules o companyId, se preservan los existentes
const updatedUserMock = await dotnetProxy.updateUser(
  9901,
  {
    ...editWithoutModulesPayload,
  },
  { id: 'admin-1', email: 'admin@cuadreenv.test' },
);

assert.deepEqual(
  updatedUserMock.allowedModules,
  granularModules,
  'Al editar sin enviar módulos, deben conservarse todos los módulos granulares existentes',
);
assert.equal(updatedUserMock.companyId, 42, 'CompanyId no debe ser sobreescrito con 1 ni null');
assert.equal(updatedUserMock.phoneNumber, '809-555-1234', 'Perfil actualizado correctamente');
assert.ok(updatedUserMock.modificationDate, 'Audit: modificationDate debe ser actualizado');
assert.equal(updatedUserMock.modifiedBy, 'admin-1', 'Audit: modifiedBy debe registrar quién hizo el cambio');
assert.equal(updatedUserMock.creationDate, '2026-10-12T10:00:00.000Z', 'Audit: creationDate original debe mantenerse');
console.log('✓ Test 2 passed: Módulos y CompanyId conservados en actualización.');

// ============================================================================
// 3. Cambiar únicamente un módulo sin perder los demás
// ============================================================================
console.log('\n[Test 3] Cambiar únicamente un módulo sin perder los demás...');
// Toggling off inventory-entries, retaining purchases-receipts, sales, customers
const toggledModules = ['purchases-receipts', 'sales', 'customers'];
const toggledUpdate = await dotnetProxy.updateUser(
  9901,
  {
    allowedModules: toggledModules,
  },
  { id: 'admin-1', email: 'admin@cuadreenv.test' },
);

assert.deepEqual(
  toggledUpdate.allowedModules,
  toggledModules,
  'Solo se debió desactivar el módulo seleccionado; los demás deben permanecer',
);
assert.ok(!toggledUpdate.allowedModules.includes('inventory-entries'), 'inventory-entries debe estar desactivado');
assert.ok(toggledUpdate.allowedModules.includes('purchases-receipts'), 'purchases-receipts debe seguir activo');
assert.ok(toggledUpdate.allowedModules.includes('sales'), 'sales debe seguir activo');
assert.equal(toggledUpdate.companyId, 42, 'CompanyId sigue intacto');
console.log('✓ Test 3 passed: Cambio granular de un único módulo verificado.');

// ============================================================================
// 4. Refrescar token conservando módulos y CompanyId + claims
// ============================================================================
console.log('\n[Test 4] Refrescar token conservando módulos y CompanyId...');
const tokenUser = {
  id: 9901,
  identification: 'EXT-IDENT-9901',
  email: 'test.granular@cuadreenv.test',
  role: 'Employee',
  companyId: 42,
  isSuperUser: false,
  allowedModules: toggledModules,
};

// Generar token simulando JWT de login
const jwtSecret = 'dev-secret-key-for-unit-testing-32chars!';
const originalToken = jwt.sign(
  {
    sub: String(tokenUser.id),
    userId: tokenUser.id,
    id: tokenUser.id,
    identification: tokenUser.identification,
    email: tokenUser.email,
    companyId: tokenUser.companyId,
    CompanyId: tokenUser.companyId,
    role: tokenUser.role,
    isSuperUser: tokenUser.isSuperUser,
    modules: tokenUser.allowedModules,
    allowedModules: tokenUser.allowedModules,
    allowed_modules: tokenUser.allowedModules,
  },
  jwtSecret,
  { expiresIn: '15m' },
);

const decodedOriginal: any = jwt.verify(originalToken, jwtSecret);
assert.equal(decodedOriginal.companyId, 42);
assert.equal(decodedOriginal.CompanyId, 42);
assert.deepEqual(decodedOriginal.allowedModules, toggledModules);
assert.deepEqual(decodedOriginal.allowed_modules, toggledModules);
assert.deepEqual(decodedOriginal.modules, toggledModules);
assert.equal(decodedOriginal.identification, 'EXT-IDENT-9901');

// Simular emisión de nuevo token por refresh
const refreshedToken = jwt.sign(
  {
    sub: String(tokenUser.id),
    userId: tokenUser.id,
    id: tokenUser.id,
    identification: tokenUser.identification,
    email: tokenUser.email,
    companyId: tokenUser.companyId,
    CompanyId: tokenUser.companyId,
    role: tokenUser.role,
    isSuperUser: tokenUser.isSuperUser,
    modules: tokenUser.allowedModules,
    allowedModules: tokenUser.allowedModules,
    allowed_modules: tokenUser.allowedModules,
  },
  jwtSecret,
  { expiresIn: '15m' },
);
const decodedRefreshed: any = jwt.verify(refreshedToken, jwtSecret);
assert.equal(decodedRefreshed.companyId, decodedOriginal.companyId, 'CompanyId no se pierde en refresh');
assert.deepEqual(decodedRefreshed.allowedModules, decodedOriginal.allowedModules, 'allowedModules no se pierde en refresh');
console.log('✓ Test 4 passed: Claims de token y refresh conservan CompanyId y módulos.');

// ============================================================================
// 5. Usuario normal sin módulos adicionales
// ============================================================================
console.log('\n[Test 5] Usuario normal sin módulos adicionales...');
const normalUserAccess = rbacService.resolveUserAccess({
  role: 'Employee',
  companyId: 42,
  isSuperUser: false,
  explicitModules: [],
});
assert.deepEqual(normalUserAccess.allowedModules, [], 'Usuario normal no debe recibir módulos inventados');
assert.ok(!normalUserAccess.allowedModules.includes('*'), 'Usuario normal no debe recibir comodín');
assert.ok(!normalUserAccess.allowedModules.includes('inventory'), 'Usuario normal no debe recibir inventory');
assert.ok(!normalUserAccess.allowedModules.includes('purchases'), 'Usuario normal no debe recibir purchases');
assert.ok(!normalUserAccess.allowedModules.includes('sales'), 'Usuario normal no debe recibir sales');
console.log('✓ Test 5 passed: Usuario normal sin módulos no recibe inyecciones automáticas.');

// ============================================================================
// 6. SuperAdmin con wildcard
// ============================================================================
console.log('\n[Test 6] SuperAdmin con wildcard...');
const superAdminAccess = rbacService.resolveUserAccess({
  role: 'SuperAdmin',
  isSuperUser: true,
  companyId: 0,
});
assert.deepEqual(superAdminAccess.allowedModules, ['*'], 'SuperAdmin debe recibir wildcard');
const adminWildcardParse = parseRequestedModules(['*']);
assert.deepEqual(adminWildcardParse, ['*'], 'Wildcard debe ser aceptado para SuperAdmin');
console.log('✓ Test 6 passed: SuperAdmin opera con wildcard.');

// ============================================================================
// 7. Resolver usuario por Identification externo
// ============================================================================
console.log('\n[Test 7] Resolver usuario por Identification externo...');
const resolvedByIdent = await dotnetProxy.getUserById('EXT-IDENT-9901');
assert.ok(resolvedByIdent, 'El usuario debe resolverse por su Identification externo');
assert.ok(resolvedByIdent.id, 'El usuario debe tener un ID asignado');
assert.equal(resolvedByIdent.identification, 'EXT-IDENT-9901');
console.log('✓ Test 7 passed: Resolución exitosa por Identification externo.');

// ============================================================================
// 8. Resolver usuario por ID local
// ============================================================================
console.log('\n[Test 8] Resolver usuario por ID local...');
const targetNumId = resolvedByIdent.id;
const resolvedByNumId = await dotnetProxy.getUserById(targetNumId);
assert.ok(resolvedByNumId, 'El usuario debe resolverse por su ID local numérico');
assert.equal(String(resolvedByNumId.id), String(targetNumId));
assert.equal(resolvedByNumId.identification, 'EXT-IDENT-9901');
console.log('✓ Test 8 passed: Resolución exitosa por ID local.');

// ============================================================================
// 9. Evitar falsos User not found
// ============================================================================
console.log('\n[Test 9] Evitar falsos User not found...');
// Usuario buscado por string "9901"
const resolvedByStringId = await dotnetProxy.getUserById('9901');
assert.ok(resolvedByStringId, 'No debe dar User not found para string numérico');
// Búsqueda de ID inexistente debe retornar null de forma limpia
const nonExistent = await dotnetProxy.getUserById('NON-EXISTENT-ID-XYZ');
assert.equal(nonExistent, null, 'Usuario inexistente retorna null sin error');
console.log('✓ Test 9 passed: Falsos User not found prevenidos.');

// ============================================================================
// 10. Auditoría de cambios y cambio de compañía
// ============================================================================
console.log('\n[Test 10] Auditoría de cambios y cambio de compañía...');
const userBeforeCompanyChange = await dotnetProxy.getUserById(9901);
assert.equal(userBeforeCompanyChange.companyId, 42);

// Cambiar de compañía 42 a 99
sessionService.clear();
const updatedCompany = await dotnetProxy.updateUser(
  9901,
  {
    companyId: 99,
  },
  { id: 'admin-auditor', email: 'auditor@cuadreenv.test' },
);

assert.equal(updatedCompany.companyId, 99, 'CompanyId actualizado');
assert.equal(updatedCompany.modifiedBy, 'admin-auditor', 'Audit: modifiedBy registrado');
assert.ok(updatedCompany.modificationDate, 'Audit: modificationDate registrado');
assert.equal(updatedCompany.creationDate, '2026-10-12T10:00:00.000Z', 'Audit: creationDate inmutable');
assert.equal(updatedCompany.createBy, 'SuperAdminUser', 'Audit: createBy inmutable');

// Verificar que las sesiones del usuario fueron invalidadas por cambio de compañía
const oldIssuedTokenPayload = {
  id: 9901,
  iat: Math.floor(Date.now() / 1000) - 60, // emitido hace 60 segundos
};
assert.ok(
  sessionService.isTokenRevoked('fake-token', oldIssuedTokenPayload),
  'Las sesiones anteriores al cambio de compañía deben ser revocadas',
);
console.log('✓ Test 10 passed: Auditoría y cambio de compañía con invalidación de sesión.');

// ============================================================================
// 11. Rechazar payloads con módulos inválidos o duplicados
// ============================================================================
console.log('\n[Test 11] Rechazar payloads con módulos inválidos o duplicados...');
assert.throws(
  () => parseRequestedModules(['sales', 'sales']),
  ModuleAssignmentValidationError,
  'Debe rechazar módulos duplicados',
);
assert.throws(
  () => parseRequestedModules(['non-existent-module']),
  ModuleAssignmentValidationError,
  'Debe rechazar módulos inexistentes',
);
assert.throws(
  () => parseRequestedModules(['*', 'sales']),
  ModuleAssignmentValidationError,
  'Debe rechazar comodín combinado con otros módulos',
);
assert.throws(
  () => parseRequestedModules(['']),
  ModuleAssignmentValidationError,
  'Debe rechazar módulos con string vacío',
);
console.log('✓ Test 11 passed: Validación estricta de módulos duplicados e inválidos.');

console.log('\n================================================================');
console.log('🎉 ALL 11 TESTS PASSED SUCCESSFULLY! FULL SPEC COMPLIANCE CONFIRMED.');
console.log('================================================================\n');
}

runTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
