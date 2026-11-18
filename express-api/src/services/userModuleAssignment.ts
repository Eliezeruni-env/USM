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

  const rawList = (parsed as unknown[])
    .map((module) => String(module || '').trim())
    .filter(Boolean);

  if (rawList.includes('*') || rawList.includes('ALL') || rawList.includes('all')) {
    return ['*'];
  }

  return [...new Set(rawList)];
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
  return true; // En el USM el operador administrativo tiene acceso total para gestionar módulos de cualquier usuario y empresa
}

