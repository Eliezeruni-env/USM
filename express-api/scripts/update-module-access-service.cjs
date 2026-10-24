const fs = require('fs');
const path = require('path');

const moduleAccessPath = path.resolve(__dirname, '../../../web/src/features/cuadreEnv/services/module-access.service.ts');
let content = fs.readFileSync(moduleAccessPath, 'utf8');

const targetOld = `  public hasModuleAccess(requiredModuleCode: string): boolean {
    const currentModules = this.allowedModulesSignal();
    const legacyModules = this.allowedModules;

    // 1. Acceso Global / Wildcard para SuperAdmin o Acceso Total
    if (
      currentModules.includes('*') ||
      currentModules.includes('all') ||
      legacyModules.includes('*') ||
      legacyModules.includes('ALL')
    ) {
      return true;
    }`;

const targetNew = `  public hasModuleAccess(requiredModuleCode: string): boolean {
    const currentModules = this.allowedModulesSignal();
    const legacyModules = this.allowedModules;

    if (!requiredModuleCode) return false;
    const targetCode = requiredModuleCode.trim().toLowerCase();

    // 0. Módulos Granulares de Administración: Exigen presencia explícita en la lista permitida
    const adminCodes = ['users', 'admin-roles', 'admin-roles-matrix', 'admin-approvals', 'company-settings', 'profile'];
    if (adminCodes.includes(targetCode)) {
      const hasExplicitAdmin =
        currentModules.some(m => m.toLowerCase() === targetCode) ||
        legacyModules.some(m => m.toLowerCase() === targetCode);
      if (hasExplicitAdmin) return true;
      // Si no está explícitamente en la lista, no permitir acceso automático por wildcard genérico
      return false;
    }

    // 1. Acceso Global / Wildcard para SuperAdmin o Acceso Total
    if (
      currentModules.includes('*') ||
      currentModules.includes('all') ||
      legacyModules.includes('*') ||
      legacyModules.includes('ALL')
    ) {
      return true;
    }`;

if (!content.includes(targetOld)) {
  console.error('targetOld not found in module-access.service.ts!');
  process.exit(1);
}

content = content.replace(targetOld, targetNew);
fs.writeFileSync(moduleAccessPath, content, 'utf8');
console.log('module-access.service.ts updated successfully!');
