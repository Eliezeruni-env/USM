import { CUADRE_ENV_ALL_ITEMS, SAAS_MODULES } from '../constants/modules.constant';
import { AuthenticatedUser } from '../types';

const acceptedModuleIds = new Set([
  ...CUADRE_ENV_ALL_ITEMS.map((item) => item.id),
  ...SAAS_MODULES.map((module) => module.code),
  'category',
  'categories',
  'corporate',
  'distribution',
  'detail-sales',
  'detail_sales',
  'quotations',
  'services',
  'appointments-citas',
  'kiosk',
  'standard',
  'retail',
  'distribution-b2b',
  'enterprise'
].map((id) => id.toLowerCase()));

export class ModuleAssignmentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ModuleAssignmentValidationError';
  }
}

export function parseRequestedModules(value: unknown): string[] {
  let parsed = value;
  if (typeof parsed === 'string') {
    const trimmed = parsed.trim();
    if (trimmed === '*' || trimmed === 'ALL' || trimmed === 'all') {
      return ['*'];
    }
    try {
      parsed = JSON.parse(parsed);
    } catch {
      parsed = trimmed.includes(',') ? trimmed.split(',').map(s => s.trim()) : [trimmed];
    }
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  const rawList = (parsed as unknown[]).map((module) => String(module ?? '').trim());

  if (rawList.some((module) => !module)) {
    throw new ModuleAssignmentValidationError('Los módulos no pueden estar vacíos.');
  }

  const hasWildcard = rawList.some((module) => ['*', 'all'].includes(module.toLowerCase()));
  if (hasWildcard && rawList.length !== 1) {
    throw new ModuleAssignmentValidationError('El comodín debe asignarse por sí solo.');
  }
  if (hasWildcard) {
    return ['*'];
  }

  const normalized = rawList.map((module) => module.toLowerCase());
  if (new Set(normalized).size !== normalized.length) {
    throw new ModuleAssignmentValidationError('No se permiten módulos duplicados.');
  }

  const invalidModule = rawList.find((module) => !acceptedModuleIds.has(module.toLowerCase()));
  if (invalidModule) {
    throw new ModuleAssignmentValidationError(`Módulo no reconocido: ${invalidModule}.`);
  }

  return rawList;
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

  return operator.isSuperAdmin === true || operator.isSuperUser === true || role === 'superadmin';
}

export function canManageUserModules(
  operator: AuthenticatedUser | undefined,
  targetCompanyId: unknown,
): boolean {
  if (!operator) return false;
  if (isGlobalOperator(operator)) return true;

  const role = String(operator.role || '').trim().toLowerCase();
  const tenantAdminRoles = new Set(['admin', 'administrator', 'administrador', 'companyadmin', 'tenantadmin']);
  const operatorCompanyId = Number(operator.companyId);
  const targetId = Number(targetCompanyId);

  return (
    tenantAdminRoles.has(role) &&
    Number.isSafeInteger(operatorCompanyId) &&
    operatorCompanyId > 0 &&
    Number.isSafeInteger(targetId) &&
    targetId > 0 &&
    operatorCompanyId === targetId
  );
}

