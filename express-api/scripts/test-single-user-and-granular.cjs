const { rbacService } = require('../dist/services/rbac.service');
const assert = require('node:assert/strict');

console.log('=== TEST A: Single User (canCreateEmployees: false) with users module assigned ===');
const resA = rbacService.resolveUserAccess({
  role: 'Admin',
  isSuperUser: false,
  canCreateEmployees: false,
  AllowedModulesJson: '["sales", "users"]'
});
console.log('Result A:', resA);
assert.ok(!resA.modules.includes('users'), 'Module users must be stripped when canCreateEmployees is false');
assert.ok(!resA.permissions.includes('users:create'), 'users:create must be stripped');
assert.ok(!resA.permissions.includes('employees.create'), 'employees.create must be stripped');
assert.equal(resA.canCreateEmployees, false, 'canCreateEmployees must be false');
console.log('✅ TEST A PASSED');

console.log('\n=== TEST B: Business with Employees (canCreateEmployees: true) with users module ===');
const resB = rbacService.resolveUserAccess({
  role: 'Admin',
  isSuperUser: false,
  canCreateEmployees: true,
  AllowedModulesJson: '["sales", "users"]'
});
console.log('Result B:', resB);
assert.ok(resB.modules.includes('users'), 'Module users must be included');
assert.ok(resB.permissions.includes('employees.create'), 'employees.create must be present');
assert.ok(resB.permissions.includes('users.create'), 'users.create must be present');
assert.equal(resB.canCreateEmployees, true, 'canCreateEmployees must be true');
console.log('✅ TEST B PASSED');

console.log('\n=== TEST C: Granular Operations (Only View and Create, No Edit or Delete) ===');
const resC = rbacService.resolveUserAccess({
  role: 'Employee',
  isSuperUser: false,
  canCreateEmployees: false,
  AllowedModulesJson: '["sales"]',
  PermissionsJson: '["sales:view", "sales:create"]'
});
console.log('Result C:', resC);
assert.ok(resC.permissions.includes('sales:view'), 'sales:view must be present');
assert.ok(resC.permissions.includes('sales:create'), 'sales:create must be present');
assert.ok(!resC.permissions.includes('sales:delete'), 'sales:delete must NOT be present');
assert.ok(!resC.permissions.includes('sales:edit'), 'sales:edit must NOT be present');
console.log('✅ TEST C PASSED');

console.log('\n=== TEST D: Zero Modules (All hidden) ===');
const resD = rbacService.resolveUserAccess({
  role: 'Admin',
  isSuperUser: false,
  canCreateEmployees: false,
  AllowedModulesJson: '[]'
});
console.log('Result D:', resD);
assert.equal(resD.modules.length, 0, 'No modules allowed');
assert.equal(resD.permissions.length, 0, 'No permissions allowed');
console.log('✅ TEST D PASSED');
