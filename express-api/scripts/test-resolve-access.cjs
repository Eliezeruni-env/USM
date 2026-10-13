const { rbacService } = require('../dist/services/rbac.service');

console.log('=== TEST 1: Cajero with sales and cashregister ===');
console.log(rbacService.resolveUserAccess({ role: 'Cajero', isSuperUser: false, AllowedModulesJson: '["sales","cashregister"]' }));

console.log('=== TEST 2: Admin with sales only ===');
console.log(rbacService.resolveUserAccess({ role: 'Admin', isSuperUser: false, AllowedModulesJson: '["sales"]' }));

console.log('=== TEST 3: SuperAdmin (isSuperUser: true) ===');
console.log(rbacService.resolveUserAccess({ role: 'SuperAdmin', isSuperUser: true, AllowedModulesJson: '["sales"]' }));

console.log('=== TEST 4: Admin with 0 modules ===');
console.log(rbacService.resolveUserAccess({ role: 'Admin', isSuperUser: false, AllowedModulesJson: '[]' }));
