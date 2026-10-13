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
    'dashboard', 'sales', 'cashregister', 'billing', 'receivables', 'customers',
    'inventory', 'purchases', 'reports', 'audit', 'company', 'administration', 'admin',
    'purchases-receipts', 'inventory-entries', 'receipts', 'entries',
    'users', 'admin-roles', 'admin-roles-matrix', 'company-settings', 'admin-approvals', 'profile'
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
    if (trimmed) {
      persisted.push(trimmed);
    }
  }
  return [...new Set(persisted)];
}

export function canManageUserModules(
  operator: AuthenticatedUser | undefined,
  targetCompanyId: unknown,
): boolean {
  if (!operator) return false;
  const role = String(operator.role || '').trim().toLowerCase();
  const isGlobalAdministrator =
    operator.isSuperAdmin === true ||
    operator.isSuperUser === true ||
    role === 'superadmin';
  if (isGlobalAdministrator) return true;
  if (role !== 'admin') return false;

  const operatorCompanyId = Number(operator.companyId);
  const userCompanyId = Number(targetCompanyId);
  return Number.isSafeInteger(operatorCompanyId) &&
    operatorCompanyId > 0 &&
    operatorCompanyId === userCompanyId;
}
