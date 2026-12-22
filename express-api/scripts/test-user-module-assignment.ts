import assert from 'node:assert/strict';
import {
  canManageUserModules,
  ModuleAssignmentValidationError,
  parseRequestedModules,
  parseStoredModules,
  toPersistedModuleCodes,
} from '../src/services/userModuleAssignment';
import { dbService } from '../src/services/db.service';

assert.equal(dbService.getDriver(), 'mssql');
assert.deepEqual(parseRequestedModules([]), []);
assert.deepEqual(parseRequestedModules(['sales', 'cash-register', 'customers']), [
  'sales',
  'cash-register',
  'customers',
]);
assert.deepEqual(parseRequestedModules('["*"]'), ['*']);
assert.deepEqual(toPersistedModuleCodes([]), []);
assert.deepEqual(toPersistedModuleCodes(['fraud-guardian', 'admin-roles']), ['fraud-guardian', 'admin-roles']);
assert.deepEqual(toPersistedModuleCodes(['sales', 'cash-register', 'customers']), [
  'sales',
  'cash-register',
  'customers',
]);
assert.deepEqual(toPersistedModuleCodes(['categories', 'inventory', 'cashregister']), [
  'products-settings',
  'inventory-stock',
  'cash-register',
]);
assert.deepEqual(parseStoredModules('[]'), []);
assert.deepEqual(parseStoredModules('["*"]'), ['*']);

assert.throws(
  () => parseRequestedModules(['does-not-exist']),
  ModuleAssignmentValidationError,
);
assert.throws(
  () => parseRequestedModules(['*', 'sales']),
  ModuleAssignmentValidationError,
);
assert.throws(
  () => parseRequestedModules(['']),
  ModuleAssignmentValidationError,
);
assert.throws(
  () => parseRequestedModules(['sales', 'sales']),
  ModuleAssignmentValidationError,
);

assert.equal(
  canManageUserModules({ id: 1, role: 'Admin', email: 'admin@example.test', companyId: 8 }, 8),
  true,
);
assert.equal(
  canManageUserModules({ id: 1, role: 'Admin', email: 'admin@example.test', companyId: 8 }, 9),
  false,
);
assert.equal(
  canManageUserModules({ id: 1, role: 'Employee', email: 'user@example.test', companyId: 8 }, 8),
  false,
);
assert.equal(
  canManageUserModules({ id: 1, role: 'SuperAdmin', email: 'root@example.test' }, 9),
  true,
);

console.log('User module-assignment checks passed.');
