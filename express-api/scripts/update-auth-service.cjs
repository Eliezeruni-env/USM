const fs = require('fs');
const path = require('path');

const authServicePath = path.resolve(__dirname, '../../../web/src/features/cuadreEnv/services/auth.service.ts');
let authContent = fs.readFileSync(authServicePath, 'utf8');

const oldBlock = `    // a) Retornar true si el usuario es isSuperAdmin === true o tiene el wildcard '*' en allowedModules
    if (isSuper || hasWildcard) {
      const licensed = this.licensedModules();
      if (licensed !== null && licensed.length > 0 && !licensed.includes('*')) {
        const licensedNorm = licensed.map(m => this.normalizeModuleCode(m));
        const normalizedTarget = this.normalizeModuleCode(moduleCode);
        return licensedNorm.includes(normalizedTarget);
      }
      return true;
    }

    const normalizedTarget = this.normalizeModuleCode(moduleCode);

    // b) Módulos administrativos: responder estrictamente a la lista granular de allowedModules.
    // NO retornar true automáticamente si role === 'Admin'.
    // Si a un Admin se le retiró el módulo 'users' en USM, hasModule('users') debe devolver false.
    const adminModules = ['users', 'admin-roles', 'admin-roles-matrix', 'admin-approvals', 'company-settings', 'profile'];
    if (adminModules.includes(normalizedTarget)) {
      const normalizedUserMods = userMods.map(m => this.normalizeModuleCode(m));
      return normalizedUserMods.includes(normalizedTarget);
    }`;

const newBlock = `    const normalizedTarget = this.normalizeModuleCode(moduleCode);

    // b) Módulos administrativos: responder estrictamente a la lista granular de allowedModules.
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
    }

    // a) Retornar true si el usuario es isSuperAdmin === true o tiene el wildcard '*' en allowedModules
    if (isSuper || hasWildcard) {
      const licensed = this.licensedModules();
      if (licensed !== null && licensed.length > 0 && !licensed.includes('*')) {
        const licensedNorm = licensed.map(m => this.normalizeModuleCode(m));
        return licensedNorm.includes(normalizedTarget);
      }
      return true;
    }`;

if (!authContent.includes(oldBlock)) {
  console.error('oldBlock not found in auth.service.ts!');
  process.exit(1);
}

authContent = authContent.replace(oldBlock, newBlock);
fs.writeFileSync(authServicePath, authContent, 'utf8');
console.log('auth.service.ts updated successfully!');
