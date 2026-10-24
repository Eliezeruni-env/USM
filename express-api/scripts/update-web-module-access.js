const fs = require('fs');
const path = require('path');

const targetPath = path.resolve(__dirname, '../../../web/src/features/cuadreEnv/services/module-access.service.ts');
console.log('Target path:', targetPath);

if (!fs.existsSync(targetPath)) {
  console.error('File not found:', targetPath);
  process.exit(1);
}

let content = fs.readFileSync(targetPath, 'utf8');

// 1. Agregar métricas y submódulos a GRANULAR_RESTRICTED_MODULES
const oldRestrictedSnippet = `    products: ['products', 'productos', 'catalogo'],
  };`;

const newRestrictedSnippet = `    products: ['products', 'productos', 'catalogo'],
    // Métricas, vistas ejecutivas y auditoría
    metrics: ['metrics', 'metricas', 'kpis', 'analitica'],
    'mobile-pos': ['mobile-pos', 'mobilepos', 'mobile'],
    'billing-reports-dgii': ['billing-reports-dgii', 'dgii', '606', '607'],
    'fraud-guardian': ['fraud-guardian', 'fraudguardian', 'guardian'],
    'cash-register': ['cash-register', 'cashregister', 'caja', 'cash_register'],
  };`;

if (content.includes(oldRestrictedSnippet)) {
  content = content.replace(oldRestrictedSnippet, newRestrictedSnippet);
  console.log('Updated GRANULAR_RESTRICTED_MODULES');
}

// 2. Limpiar MODULE_ALIASES para que no habiliten submódulos no seleccionados
const oldAliases = `  private readonly MODULE_ALIASES: Record<string, string[]> = {
    dashboard: ['dashboard', 'inicio', 'metrics', 'mobile-pos'],
    sales: ['sales', 'ventas', 'pos', 'quick-sale', 'mobile', 'mobile-pos'],
    cashregister: ['cashregister', 'cash-register', 'caja', 'cash_register'],
    billing: ['billing', 'facturacion', 'invoicing', 'ncf', 'billing-reports-dgii'],
    receivables: ['receivables', 'cobros', 'cuentas-por-cobrar'],
    customers: ['customers', 'clientes', 'crm'],
    inventory: ['inventory', 'inventario', 'inventory-stock'],
    purchases: ['purchases', 'compras', 'compra', 'purchases-orders'],
    reports: ['reports', 'reportes', 'metrics', 'dgii', '606', '607'],
    audit: ['audit', 'auditoria', 'fraud-guardian'],
    company: ['company', 'empresa']
  };`;

const newAliases = `  private readonly MODULE_ALIASES: Record<string, string[]> = {
    dashboard: ['dashboard', 'inicio'],
    sales: ['sales', 'ventas', 'pos', 'quick-sale'],
    cashregister: ['cashregister', 'cash-register', 'caja', 'cash_register'],
    billing: ['billing', 'facturacion', 'invoicing', 'ncf'],
    receivables: ['receivables', 'cobros', 'cuentas-por-cobrar'],
    customers: ['customers', 'clientes', 'crm'],
    inventory: ['inventory', 'inventario'],
    purchases: ['purchases', 'compras', 'compra'],
    reports: ['reports', 'reportes'],
    audit: ['audit', 'auditoria'],
    company: ['company', 'empresa']
  };`;

if (content.includes(oldAliases)) {
  content = content.replace(oldAliases, newAliases);
  console.log('Updated MODULE_ALIASES');
}

// 3. Modificar hasModuleAccess para que cuando esté vacío oculte todo y !requiredModuleCode no retorne true
const oldAccessLogic = `    // 1. Acceso Global / Wildcard para SuperAdmin o Acceso Total
    if (
      currentModules.includes('*') ||
      currentModules.includes('all') ||
      legacyModules.includes('*') ||
      legacyModules.includes('ALL')
    ) {
      return true;
    }

    if (!requiredModuleCode) return true;
    const targetCode = requiredModuleCode.trim().toLowerCase();

    // 2. Módulos universales
    if (targetCode === 'dashboard') {
      return currentModules.length > 0 || legacyModules.length > 0;
    }`;

const newAccessLogic = `    // 1. Acceso Global / Wildcard para SuperAdmin o Acceso Total
    if (
      currentModules.includes('*') ||
      currentModules.includes('all') ||
      legacyModules.includes('*') ||
      legacyModules.includes('ALL')
    ) {
      return true;
    }

    // Si todos los módulos fueron ocultados intencionalmente, bloquear acceso total
    if (currentModules.length === 0 && legacyModules.length === 0) {
      return false;
    }

    if (!requiredModuleCode) return false;
    const targetCode = requiredModuleCode.trim().toLowerCase();

    // 2. Dashboard solo visible si está en la lista de módulos permitidos
    if (targetCode === 'dashboard') {
      return (
        currentModules.some(m => ['dashboard', 'inicio'].includes(m.toLowerCase())) ||
        legacyModules.some(m => ['dashboard', 'inicio'].includes(m.toLowerCase()))
      );
    }`;

// Buscar versión flexible (por si hay variaciones de tildes/caracteres)
const regexAccess = /\/\/\s*1\.\s*Acceso Global[\s\S]*?if\s*\(!requiredModuleCode\)\s*return true;[\s\S]*?if\s*\(targetCode === 'dashboard'\)\s*\{[\s\S]*?\}/;
if (regexAccess.test(content)) {
  content = content.replace(regexAccess, newAccessLogic.trim());
  console.log('Updated hasModuleAccess logic');
} else {
  console.log('Could not match regexAccess, checking raw match');
}

fs.writeFileSync(targetPath, content, 'utf8');
console.log('File successfully updated!');
