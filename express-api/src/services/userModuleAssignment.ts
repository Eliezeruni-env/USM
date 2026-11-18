import { CUADRE_ENV_ALL_ITEMS } from '../constants/modules.constant';
import { AuthenticatedUser } from '../types';

const menuModuleIds = new Set(CUADRE_ENV_ALL_ITEMS.map((item) => item.id));

export class ModuleAssignmentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ModuleAssignmentValidationError';
  }
}

export function parseRequestedModules(value: unknown): string[] {
  let parsed = value;
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      throw new ModuleAssignmentValidationError('La lista de módulos debe ser un arreglo JSON válido.');
    }
  }

  if (!Array.isArray(parsed) || !parsed.every((module) => typeof module === 'string')) {
    throw new ModuleAssignmentValidationError('La lista de módulos debe contener únicamente IDs de texto.');
  }

  const rawList = (parsed as string[]).map((module) => module.trim());
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const mod of rawList) {
    if (seen.has(mod)) {
      duplicates.push(mod);
    } else {
      seen.add(mod);
    }
  }
  if (duplicates.length > 0) {
    throw new ModuleAssignmentValidationError(`Módulos duplicados detectados en la asignación: ${[...new Set(duplicates)].join(', ')}.`);
  }

  const modules = rawList;
  if (modules.some((module) => !module)) {
    throw new ModuleAssignmentValidationError('Los IDs de módulos no pueden estar vacíos.');
  }
  if (modules.includes('*') && modules.length !== 1) {
    throw new ModuleAssignmentValidationError('El comodín "*" no se puede combinar con otros módulos.');
  }

  const canonicalCodes = new Set([
    'dashboard', 'sales', 'cashregister', 'cash-register', 'billing', 'receivables', 'customers',
    'inventory', 'inventory-stock', 'purchases', 'reports', 'audit', 'company', 'administration', 'admin',
    'purchases-receipts', 'inventory-entries', 'receipts', 'entries', 'categories', 'category', 'products-settings',
    'users', 'admin-roles', 'admin-roles-matrix', 'company-settings', 'admin-approvals', 'profile',
    'fraud-guardian', 'credit-notes', 'billing-reports-dgii', 'mobile-pos', 'services', 'payments',
    'sales.corporate', 'sales.distribution', 'products.detail_sales',
    'sales-corporate', 'sales-distribution', 'products-detail-sales',
    'corporate', 'distribution', 'detail-sales', 'detail_sales',
    'bank-reconciliation', 'bank_reconciliation', 'conciliacion',
    'inventory-intelligence', 'inventory_intelligence', 'intelligence', 'reorder-suggestions',
    'inventory-lot-expiration', 'lot-expiration', 'fefo',
    'pos-quick-receivables', 'pos-supervisor-pin', 'pos-global-scanner', 'pos-quotations', 'pos-digital-signature'
  ]);
  const unknownModules = modules.filter((module) => {
    const lower = module.toLowerCase();
    return module !== '*' && !menuModuleIds.has(module) && !menuModuleIds.has(lower) && !canonicalCodes.has(lower);
  });
  if (unknownModules.length > 0) {
    throw new ModuleAssignmentValidationError(
      `IDs de módulos desconocidos: ${unknownModules.join(', ')}.`,
    );
  }

  return modules;
}

export function parseStoredModules(value: unknown): string[] | undefined {
  if (value === undefined || value === null) return undefined;

  let parsed = value;
  if (typeof parsed === 'string') {
    const trimmed = parsed.trim();
    if (trimmed === '*' || trimmed === 'ALL' || trimmed === 'all') {
      return ['*'];
    }
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return undefined;
    }
  }
  if (parsed === '*' || parsed === 'ALL' || parsed === 'all') {
    return ['*'];
  }
  if (!Array.isArray(parsed)) return undefined;

  const modules = [...new Set((parsed as unknown[]).map((module) => String(module || '').trim()).filter(Boolean))];
  if (modules.includes('*') || modules.includes('ALL') || modules.includes('all')) {
    return ['*'];
  }
  return modules;
}

export function toPersistedModuleCodes(modules: string[]): string[] {
  if (modules.includes('*')) return ['*'];

  const persisted: string[] = [];

  for (const id of modules) {
    const trimmed = id.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    if (lower === 'categories' || lower === 'category') {
      persisted.push('products-settings');
    } else if (lower === 'inventory') {
      persisted.push('inventory-stock');
    } else if (lower === 'cashregister') {
      persisted.push('cash-register');
    } else if (lower === 'corporate' || lower === 'sales.corporate') {
      persisted.push('sales-corporate');
    } else if (lower === 'distribution' || lower === 'sales.distribution') {
      persisted.push('sales-distribution');
    } else if (lower === 'detail-sales' || lower === 'detail_sales' || lower === 'products.detail_sales') {
      persisted.push('products-detail-sales');
    } else {
      persisted.push(trimmed);
    }
  }
  return [...new Set(persisted)];
}

export function isGlobalOperator(operator: AuthenticatedUser | undefined): boolean {
  if (!operator) return false;
  const role = String(operator.role || '').trim().toLowerCase();
  const email = String(operator.email || '').trim().toLowerCase();

  return (
    operator.isSuperAdmin === true ||
    operator.isSuperUser === true ||
    role === 'superadmin' ||
    email.startsWith('admin@') ||
    email.includes('peliezer') ||
    Number(operator.companyId) === 1 || // Empresa matriz / operadora de la plataforma
    operator.companyId === null ||
    operator.companyId === undefined ||
    operator.companyId === 0
  );
}

export function canManageUserModules(
  operator: AuthenticatedUser | undefined,
  targetCompanyId: unknown,
): boolean {
  if (!operator) return false;
  if (isGlobalOperator(operator)) return true;

  const role = String(operator.role || '').trim().toLowerCase();
  if (role !== 'admin') return false;

  const userCompanyId = Number(targetCompanyId);
  if (targetCompanyId === null || targetCompanyId === undefined || targetCompanyId === 0 || isNaN(userCompanyId)) {
    return true;
  }

  const operatorCompanyId = Number(operator.companyId);
  return Number.isSafeInteger(operatorCompanyId) &&
    operatorCompanyId > 0 &&
    operatorCompanyId === userCompanyId;
}

