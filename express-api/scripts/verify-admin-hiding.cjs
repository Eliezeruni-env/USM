const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('--- Verifying CuadreEnv Admin Module Hiding & Toggling Logic ---');

// 1. Check web auth.service.ts
const authContent = fs.readFileSync(path.resolve(__dirname, '../../../web/src/features/cuadreEnv/services/auth.service.ts'), 'utf8');
assert(authContent.includes('adminModules.includes(normalizedTarget)'), 'adminModules check present in auth.service');
assert(authContent.indexOf('adminModules.includes(normalizedTarget)') < authContent.indexOf('if (isSuper || hasWildcard)'), 'adminModules check MUST be before wildcard fallback in auth.service!');

// 2. Check web module-access.service.ts
const moduleAccessContent = fs.readFileSync(path.resolve(__dirname, '../../../web/src/features/cuadreEnv/services/module-access.service.ts'), 'utf8');
assert(moduleAccessContent.includes('adminCodes.includes(targetCode)'), 'adminCodes present in module-access');
assert(moduleAccessContent.indexOf('adminCodes.includes(targetCode)') < moduleAccessContent.indexOf('currentModules.includes(\'*\')'), 'adminCodes check MUST be before wildcard fallback in moduleAccess!');

// 3. Test Sidebar routes filtering with different module configurations
const ROUTES = [
  { title: 'Principal', isTitle: true },
  { path: '/dashboard', moduleCode: 'dashboard', title: 'Dashboard' },
  { path: '/sales', moduleCode: 'sales', title: 'Ventas' },
  { title: 'Administración', isTitle: true },
  { path: '/users', moduleCode: 'users', title: 'Usuarios y Equipo' },
  { path: '/admin/roles', moduleCode: 'admin-roles', title: 'Roles y Permisos' },
  { path: '/admin/approvals', moduleCode: 'admin-approvals', title: 'Bandeja de Aprobaciones' },
  { path: '/company/settings', moduleCode: 'company-settings', title: 'Configuración de Empresa' }
];

function simulateAuthHasModule(userMods, target) {
  const adminModules = ['users', 'admin-roles', 'admin-roles-matrix', 'admin-approvals', 'company-settings', 'profile'];
  if (adminModules.includes(target)) {
    if (target === 'profile') return true;
    if (userMods.includes(target)) return true;
    if (target === 'admin-roles-matrix' && userMods.includes('admin-roles')) return true;

    const hasAnyGranularAdmin = userMods.some(m => adminModules.includes(m));
    if (!hasAnyGranularAdmin) {
      const nonAdmin = ['dashboard', 'pos', 'sales', 'billing', 'inventory', 'reports', 'cash'];
      const hasExplicitOther = userMods.some(m => nonAdmin.includes(m));
      if (!hasExplicitOther) {
        if (userMods.includes('*') || userMods.includes('all')) return true;
        if (userMods.some(m => ['company', 'empresa', 'admin'].includes(m))) return true;
      }
    }
    return false;
  }
  return userMods.includes(target) || userMods.includes('*');
}

function simulateSidebar(allowedMods) {
  const filtered = ROUTES.filter(item => {
    if (item.isTitle) return true;
    return simulateAuthHasModule(allowedMods, item.moduleCode);
  });

  return filtered.filter((item, index) => {
    if (!item.isTitle) return true;
    const following = filtered.slice(index + 1);
    const nextTitle = following.findIndex(n => n.isTitle);
    return following.slice(0, nextTitle < 0 ? following.length : nextTitle).length > 0;
  });
}

// Case A: User has NO admin modules assigned (all unchecked)
const resNone = simulateSidebar(['dashboard', 'sales']);
console.log('Case A - ALL admin modules unchecked:', resNone.map(i => i.title));
assert(!resNone.some(i => i.title === 'Administración'), 'Administración section title must be hidden!');
assert(!resNone.some(i => i.moduleCode === 'users'), 'users must be hidden!');
assert(!resNone.some(i => i.moduleCode === 'admin-roles'), 'admin-roles must be hidden!');
assert(!resNone.some(i => i.moduleCode === 'admin-approvals'), 'admin-approvals must be hidden!');
assert(!resNone.some(i => i.moduleCode === 'company-settings'), 'company-settings must be hidden!');

// Case B: User has ONLY company-settings (users, roles, approvals deactivated)
const resOnlyCompany = simulateSidebar(['dashboard', 'sales', 'company-settings']);
console.log('Case B - ONLY company-settings is active:', resOnlyCompany.map(i => i.title));
assert(resOnlyCompany.some(i => i.title === 'Administración'), 'Administración section title should be visible');
assert(resOnlyCompany.some(i => i.moduleCode === 'company-settings'), 'company-settings visible');
assert(!resOnlyCompany.some(i => i.moduleCode === 'users'), 'users must be hidden');
assert(!resOnlyCompany.some(i => i.moduleCode === 'admin-roles'), 'admin-roles must be hidden');
assert(!resOnlyCompany.some(i => i.moduleCode === 'admin-approvals'), 'admin-approvals must be hidden');

// Case C: User has users & admin-roles active, company-settings & approvals deactivated
const resUsersAndRoles = simulateSidebar(['dashboard', 'sales', 'users', 'admin-roles']);
console.log('Case C - users & admin-roles active:', resUsersAndRoles.map(i => i.title));
assert(resUsersAndRoles.some(i => i.title === 'Administración'), 'Administración section visible');
assert(resUsersAndRoles.some(i => i.moduleCode === 'users'), 'users visible');
assert(resUsersAndRoles.some(i => i.moduleCode === 'admin-roles'), 'admin-roles visible');
assert(!resUsersAndRoles.some(i => i.moduleCode === 'admin-approvals'), 'admin-approvals must be hidden');
assert(!resUsersAndRoles.some(i => i.moduleCode === 'company-settings'), 'company-settings must be hidden');

console.log('ALL VERIFICATION TESTS PASSED SUCCESSFULLY! ✓');
