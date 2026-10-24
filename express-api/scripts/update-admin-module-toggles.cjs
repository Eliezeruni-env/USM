const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('=== Updating CuadreEnv Web Services for Granular Admin Module Activation/Deactivation ===');

// 1. Update auth.service.ts
const authServicePath = path.resolve(__dirname, '../../../web/src/features/cuadreEnv/services/auth.service.ts');
let authContent = fs.readFileSync(authServicePath, 'utf8');

// Locate the adminModules block in hasModule
const adminRegex = /const adminModules = \[\s*'users',\s*'admin-roles',\s*'admin-roles-matrix',\s*'admin-approvals',\s*'company-settings',\s*'profile',?\s*\];[\s\S]*?(?=\/\/ a\) Retornar true si el usuario es isSuperAdmin)/;

const targetAuthBlock = `const adminModules = [
      'users',
      'admin-roles',
      'admin-roles-matrix',
      'admin-approvals',
      'company-settings',
      'profile',
    ];
    if (adminModules.includes(normalizedTarget)) {
      if (normalizedTarget === 'profile') return true;

      // SuperAdmin de plataforma siempre tiene acceso total
      if (isSuper) {
        return true;
      }

      const normalizedUserMods = userMods.map((m) =>
        this.normalizeModuleCode(m),
      );

      // Verificación granular directa
      if (normalizedUserMods.includes(normalizedTarget)) {
        return true;
      }

      // 'admin-roles-matrix' es accesible si tiene 'admin-roles'
      if (
        normalizedTarget === 'admin-roles-matrix' &&
        normalizedUserMods.includes('admin-roles')
      ) {
        return true;
      }

      // Si el usuario tiene explícitamente configurados módulos administrativos,
      // no recurrir a wildcards ni aliases 'company': respetar estrictamente la lista granular.
      const hasAnyGranularAdmin = normalizedUserMods.some((m) =>
        adminModules.includes(m),
      );
      if (!hasAnyGranularAdmin) {
        const nonAdminModules = [
          'dashboard',
          'pos',
          'sales',
          'billing',
          'inventory',
          'reports',
          'cash',
        ];
        const hasExplicitOtherModules = normalizedUserMods.some((m) =>
          nonAdminModules.includes(m),
        );
        // Solo para cuentas legacy sin configuración granular alguna
        if (!hasExplicitOtherModules) {
          if (hasWildcard) return true;
          if (
            normalizedUserMods.some((m) =>
              ['company', 'empresa', 'admin', 'administration'].includes(m),
            )
          ) {
            return true;
          }
        }
      }

      return false;
    }

    `;

if (!adminRegex.test(authContent)) {
  console.error('Error: adminRegex not matched in auth.service.ts');
  process.exit(1);
}

authContent = authContent.replace(adminRegex, targetAuthBlock);
fs.writeFileSync(authServicePath, authContent, 'utf8');
console.log('✓ auth.service.ts updated successfully.');

// 2. Update module-access.service.ts
const moduleAccessPath = path.resolve(__dirname, '../../../web/src/features/cuadreEnv/services/module-access.service.ts');
let moduleAccessContent = fs.readFileSync(moduleAccessPath, 'utf8');

const accessRegex = /\/\/ 0\. Módulos Granulares de Administración[\s\S]*?(?=\/\/ 1\. Acceso Global \/ Wildcard)/;

const targetAccessBlock = `// 0. Módulos Granulares de Administración
    const adminCodes = ['users', 'admin-roles', 'admin-roles-matrix', 'admin-approvals', 'company-settings', 'profile'];
    if (adminCodes.includes(targetCode)) {
      if (targetCode === 'profile') return true;

      const allMods = [...currentModules, ...legacyModules].map(m => m.toLowerCase().trim());

      // Verificación granular directa
      if (allMods.includes(targetCode)) return true;
      if (targetCode === 'admin-roles-matrix' && allMods.includes('admin-roles')) return true;

      // Si el usuario tiene configurados módulos administrativos, respetar la lista granular
      const hasAnyGranularAdmin = allMods.some(m => adminCodes.includes(m));
      if (!hasAnyGranularAdmin) {
        const nonAdminModules = ['dashboard', 'pos', 'sales', 'billing', 'inventory', 'reports', 'cash'];
        const hasExplicitOtherModules = allMods.some(m => nonAdminModules.includes(m));
        // Solo para cuentas legacy sin configuración granular
        if (!hasExplicitOtherModules) {
          if (allMods.includes('*') || allMods.includes('all')) return true;
          if (allMods.some(m => ['company', 'empresa', 'admin', 'administration'].includes(m))) return true;
        }
      }

      return false;
    }

    `;

if (!accessRegex.test(moduleAccessContent)) {
  console.error('Error: accessRegex not matched in module-access.service.ts');
  process.exit(1);
}

moduleAccessContent = moduleAccessContent.replace(accessRegex, targetAccessBlock);
fs.writeFileSync(moduleAccessPath, moduleAccessContent, 'utf8');
console.log('✓ module-access.service.ts updated successfully.');

console.log('=== All files updated successfully! ===');
