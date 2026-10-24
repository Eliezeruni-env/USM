const fs = require('fs');
const path = require('path');

const moduleAccessPath = path.resolve(__dirname, '../../../web/src/features/cuadreEnv/services/module-access.service.ts');
const authServicePath = path.resolve(__dirname, '../../../web/src/features/cuadreEnv/services/auth.service.ts');

// 1. Patch module-access.service.ts
let modContent = fs.readFileSync(moduleAccessPath, 'utf8');

const oldModBlock = `    // 0. Módulos Granulares de Administración: Exigen presencia explícita en la lista permitida
    const adminCodes = ['users', 'admin-roles', 'admin-roles-matrix', 'admin-approvals', 'company-settings', 'profile'];
    if (adminCodes.includes(targetCode)) {
      const hasExplicitAdmin =
        currentModules.some(m => m.toLowerCase() === targetCode) ||
        legacyModules.some(m => m.toLowerCase() === targetCode);
      if (hasExplicitAdmin) return true;
      // Si no está explícitamente en la lista, no permitir acceso automático por wildcard genérico
      return false;
    }`;

const newModBlock = `    // 0. Módulos Granulares de Administración
    const adminCodes = ['users', 'admin-roles', 'admin-roles-matrix', 'admin-approvals', 'company-settings', 'profile'];
    if (adminCodes.includes(targetCode)) {
      if (targetCode === 'profile') return true;

      // 1. Acceso si tiene comodín global (* / all)
      if (
        currentModules.includes('*') ||
        currentModules.includes('all') ||
        legacyModules.includes('*') ||
        legacyModules.includes('ALL')
      ) {
        return true;
      }

      // 2. Acceso si tiene el módulo padre de empresa / administración
      const hasCompanyParent =
        currentModules.some(m => ['company', 'empresa', 'admin', 'administration'].includes(m.toLowerCase())) ||
        legacyModules.some(m => ['company', 'empresa', 'admin', 'administration'].includes(m.toLowerCase()));
      if (hasCompanyParent) return true;

      // 3. Verificación granular directa
      const hasExplicitAdmin =
        currentModules.some(m => m.toLowerCase() === targetCode) ||
        legacyModules.some(m => m.toLowerCase() === targetCode);
      return hasExplicitAdmin;
    }`;

if (modContent.includes(oldModBlock)) {
  modContent = modContent.replace(oldModBlock, newModBlock);
  fs.writeFileSync(moduleAccessPath, modContent, 'utf8');
  console.log('module-access.service.ts patched successfully!');
} else {
  console.log('oldModBlock not matched directly, inspecting normalized content...');
  const normalizedMod = modContent.replace(/\r\n/g, '\n');
  const normalizedOld = oldModBlock.replace(/\r\n/g, '\n');
  if (normalizedMod.includes(normalizedOld)) {
    modContent = normalizedMod.replace(normalizedOld, newModBlock.replace(/\r\n/g, '\n'));
    fs.writeFileSync(moduleAccessPath, modContent, 'utf8');
    console.log('module-access.service.ts patched with LF successfully!');
  } else {
    console.warn('Could not find oldModBlock in module-access.service.ts');
  }
}

// 2. Patch auth.service.ts
let authContent = fs.readFileSync(authServicePath, 'utf8');

const oldAuthBlock = `    // b) Módulos administrativos: responder estrictamente a la lista granular de allowedModules.
    // NO retornar true automáticamente si role === 'Admin'.
    // Si a un Admin se le retiró el módulo 'users', 'admin-roles', 'admin-approvals' o 'company-settings' en USM, hasModule debe devolver false.
    const adminModules = ['users', 'admin-roles', 'admin-roles-matrix', 'admin-approvals', 'company-settings', 'profile'];
    if (adminModules.includes(normalizedTarget)) {
      const isPlatformSuper = this.isSuperAdmin() === true || (this.currentRole()?.toLowerCase() === 'superadmin');
      const normalizedUserMods = userMods.map(m => this.normalizeModuleCode(m));
      if (normalizedUserMods.includes('*')) {
        return isPlatformSuper;
      }
      return normalizedUserMods.includes(normalizedTarget);
    }`;

const newAuthBlock = `    // b) Módulos administrativos: responder a la lista granular o al módulo general de administración.
    // Si a un Admin se le retiró el módulo 'users', 'admin-roles', 'admin-approvals' o 'company-settings' en USM, hasModule debe devolver false.
    const adminModules = ['users', 'admin-roles', 'admin-roles-matrix', 'admin-approvals', 'company-settings', 'profile'];
    if (adminModules.includes(normalizedTarget)) {
      if (normalizedTarget === 'profile') return true;

      const normalizedUserMods = userMods.map(m => this.normalizeModuleCode(m));

      // Si tiene comodín global '*' o 'ALL', o rol SuperAdmin, dar acceso completo
      if (hasWildcard || isSuper) {
        return true;
      }

      // Si tiene el módulo general de empresa / administración
      if (normalizedUserMods.some(m => ['company', 'empresa', 'admin', 'administration'].includes(m))) {
        return true;
      }

      return normalizedUserMods.includes(normalizedTarget);
    }`;

if (authContent.includes(oldAuthBlock)) {
  authContent = authContent.replace(oldAuthBlock, newAuthBlock);
  fs.writeFileSync(authServicePath, authContent, 'utf8');
  console.log('auth.service.ts patched successfully!');
} else {
  const normalizedAuth = authContent.replace(/\r\n/g, '\n');
  const normalizedOldAuth = oldAuthBlock.replace(/\r\n/g, '\n');
  if (normalizedAuth.includes(normalizedOldAuth)) {
    authContent = normalizedAuth.replace(normalizedOldAuth, newAuthBlock.replace(/\r\n/g, '\n'));
    fs.writeFileSync(authServicePath, authContent, 'utf8');
    console.log('auth.service.ts patched with LF successfully!');
  } else {
    console.warn('Could not find oldAuthBlock in auth.service.ts');
  }
}
