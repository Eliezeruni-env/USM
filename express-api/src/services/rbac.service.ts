// ============================================================================
// rbac.service.ts - Catálogo Canónico RBAC, Roles Multi-Tenant y Módulos
// CuadreEnv USM - Unified SaaS & User Management Platform
// ============================================================================

import { SAAS_MODULES, SaasModule } from '../constants/modules.constant';

export interface CanonicalModule {
  code: string;
  name: string;
  description: string;
  frontendRoutes: string[];
  actions: ('view' | 'create' | 'edit' | 'delete' | 'approve' | 'export')[];
  displayOrder: number;
}

export interface CanonicalPermission {
  id: string;
  moduleCode: string;
  action: 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export';
  token: string;
  description: string;
}

export interface UsmRole {
  id: string | number;
  companyId: number; // 0 = Sistema global, > 0 = Tenant específico
  companyName?: string;
  name: string;
  description: string;
  color: string;
  isSystemRole: boolean;
  userCount?: number;
  modules: string[];
  permissions: string[];
  createdAt: string;
  updatedAt?: string;
}

// Catálogo Oficial de Módulos del SaaS CuadreEnv desde constante oficial
export const CANONICAL_MODULES: CanonicalModule[] = SAAS_MODULES.map((m, index) => ({
  code: m.code,
  name: m.name,
  description: m.description,
  frontendRoutes: m.routes || [`/${m.code}`],
  actions: m.actions,
  displayOrder: index + 1
}));

// Generar lista exhaustiva de todos los tokens de permisos canónicos
export const CANONICAL_PERMISSIONS: CanonicalPermission[] = CANONICAL_MODULES.flatMap(mod =>
  mod.actions.map(action => ({
    id: `${mod.code}:${action}`,
    moduleCode: mod.code,
    action,
    token: `${mod.code}:${action}`,
    description: `Permiso para acción '${action}' en módulo '${mod.name}'`
  }))
);

const ALL_PERMISSION_TOKENS = CANONICAL_PERMISSIONS.map(p => p.token);
const ALL_MODULE_CODES = CANONICAL_MODULES.map(m => m.code);

// Almacén en memoria de Roles (Sistema + Personalizados Multi-Tenant)
let rolesStore: UsmRole[] = [
  {
    id: 1,
    companyId: 0,
    name: 'SuperAdmin',
    description: 'Control irrestricto de todo el sistema SaaS CuadreEnv y todos los tenants',
    color: '#4B3FDE',
    isSystemRole: true,
    userCount: 2,
    modules: ALL_MODULE_CODES,
    permissions: ALL_PERMISSION_TOKENS,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 2,
    companyId: 0,
    name: 'Admin',
    description: 'Administrador de empresa con acceso total a todos los módulos contratados',
    color: '#4B3FDE',
    isSystemRole: true,
    userCount: 8,
    modules: ALL_MODULE_CODES,
    permissions: ALL_PERMISSION_TOKENS,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 3,
    companyId: 0,
    name: 'Supervisor',
    description: 'Supervisión de operaciones, arqueo de caja, auditoría e inventario',
    color: '#10B981',
    isSystemRole: true,
    userCount: 5,
    modules: ['dashboard', 'sales', 'cashregister', 'inventory', 'customers', 'audit', 'reports'],
    permissions: [
      'dashboard:view',
      'sales:view', 'sales:create', 'sales:edit', 'sales:export',
      'cashregister:view', 'cashregister:create', 'cashregister:edit', 'cashregister:approve',
      'inventory:view', 'inventory:create', 'inventory:edit',
      'customers:view', 'customers:create', 'customers:edit',
      'audit:view', 'audit:approve',
      'reports:view', 'reports:export'
    ],
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 4,
    companyId: 0,
    name: 'Cajero',
    description: 'Operación diaria de caja, facturación rápida y registro de turnos',
    color: '#F59E0B',
    isSystemRole: true,
    userCount: 12,
    modules: ['dashboard', 'sales', 'cashregister', 'customers'],
    permissions: [
      'sales:view',
      'sales:create',
      'cashregister:view',
      'cashregister:create',
      'customers:view'
    ],
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 6,
    companyId: 0,
    name: 'Cajero POS',
    description: 'Punto de venta diario, arqueos y turnos de caja',
    color: '#F59E0B',
    isSystemRole: true,
    userCount: 8,
    modules: ['dashboard', 'sales', 'cashregister', 'customers'],
    permissions: [
      'sales:view',
      'sales:create',
      'cashregister:view',
      'cashregister:create',
      'customers:view'
    ],
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 5,
    companyId: 0,
    name: 'Vendedor',
    description: 'Gestión comercial de ventas, consulta de catálogo y clientes',
    color: '#0EA5E9',
    isSystemRole: true,
    userCount: 9,
    modules: ['dashboard', 'sales', 'inventory', 'customers'],
    permissions: [
      'dashboard:view',
      'sales:view', 'sales:create',
      'inventory:view',
      'customers:view', 'customers:create'
    ],
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  // Roles de Ejemplo Personalizados por Tenant (Tenant 1: CuadreEnv, SRL)
  {
    id: 101,
    companyId: 1,
    companyName: 'CuadreEnv, SRL',
    name: 'Cajero Turno Noche',
    description: 'Rol personalizado para cajeros nocturnos con acceso a ventas, turnos de caja y clientes',
    color: '#EC4899',
    isSystemRole: false,
    userCount: 3,
    modules: ['sales', 'cashregister', 'customers'],
    permissions: [
      'sales:view', 'sales:create',
      'cashregister:view', 'cashregister:create',
      'customers:view'
    ],
    createdAt: '2026-02-15T10:00:00.000Z'
  },
  {
    id: 102,
    companyId: 1,
    companyName: 'CuadreEnv, SRL',
    name: 'Despachador Almacén',
    description: 'Personal de recepción de mercancía, entradas, salidas y órdenes de compra',
    color: '#8B5CF6',
    isSystemRole: false,
    userCount: 2,
    modules: ['inventory', 'purchases'],
    permissions: [
      'inventory:view', 'inventory:create', 'inventory:edit',
      'purchases:view', 'purchases:create'
    ],
    createdAt: '2026-02-16T12:00:00.000Z'
  },
  {
    id: 103,
    companyId: 1,
    companyName: 'CuadreEnv, SRL',
    name: 'Auditor Externo',
    description: 'Revisión y exportación de reportes DGII, arqueos de seguridad y bitácora antifraude',
    color: '#64748B',
    isSystemRole: false,
    userCount: 1,
    modules: ['reports', 'audit'],
    permissions: [
      'reports:view', 'reports:export',
      'audit:view', 'audit:export'
    ],
    createdAt: '2026-02-18T15:30:00.000Z'
  }
];

let nextRoleId = 104;

export const rbacService = {
  getCanonicalModules(): CanonicalModule[] {
    return CANONICAL_MODULES;
  },

  getCanonicalPermissions(): CanonicalPermission[] {
    return CANONICAL_PERMISSIONS;
  },

  getRoles(companyId?: number): UsmRole[] {
    if (companyId === undefined || companyId === null || Number(companyId) === 0) {
      return [...rolesStore];
    }
    const cId = Number(companyId);
    // Retornar roles del sistema (companyId = 0) más los roles personalizados del tenant específico
    return rolesStore.filter(r => r.companyId === 0 || r.companyId === cId);
  },

  getRoleById(id: string | number): UsmRole | undefined {
    return rolesStore.find(r => String(r.id) === String(id));
  },

  findRoleByNameAndCompany(name: string, companyId: number = 0): UsmRole | undefined {
    const cleanName = name.trim().toLowerCase();
    // 1. Buscar coincidencia exacta en el tenant
    const inTenant = rolesStore.find(r => r.companyId === companyId && r.name.toLowerCase() === cleanName);
    if (inTenant) return inTenant;
    // 2. Buscar en roles de sistema global
    return rolesStore.find(r => r.companyId === 0 && r.name.toLowerCase() === cleanName);
  },

  createRole(data: {
    name: string;
    description?: string;
    color?: string;
    companyId: number;
    companyName?: string;
    modules: string[];
    permissions?: string[];
  }): UsmRole {
    const companyId = Number(data.companyId || 1);
    const cleanName = data.name.trim();

    // Validar nombre único en la empresa
    const existing = rolesStore.find(r => r.companyId === companyId && r.name.toLowerCase() === cleanName.toLowerCase());
    if (existing) {
      throw new Error(`Ya existe un rol con el nombre "${cleanName}" en esta empresa.`);
    }

    // Normalizar módulos seleccionados
    const selectedModules = (data.modules || []).filter(m => ALL_MODULE_CODES.includes(m));

    // Si se enviaron permisos explícitos, validarlos; si no, otorgar 'view' por defecto para cada módulo seleccionado
    let selectedPerms = (data.permissions || []).filter(p => ALL_PERMISSION_TOKENS.includes(p));
    if (selectedPerms.length === 0 && selectedModules.length > 0) {
      selectedPerms = selectedModules.map(m => `${m}:view`);
    }

    // Asegurar que si un módulo está en modules, al menos tenga el permiso :view si no se especificó otro
    selectedModules.forEach(mod => {
      const hasAny = selectedPerms.some(p => p.startsWith(`${mod}:`));
      if (!hasAny) {
        selectedPerms.push(`${mod}:view`);
      }
    });

    const newRole: UsmRole = {
      id: nextRoleId++,
      companyId,
      companyName: data.companyName,
      name: cleanName,
      description: data.description || `Rol personalizado para ${cleanName}`,
      color: data.color || '#4B3FDE',
      isSystemRole: false,
      userCount: 0,
      modules: selectedModules,
      permissions: Array.from(new Set(selectedPerms)),
      createdAt: new Date().toISOString()
    };

    rolesStore.push(newRole);
    return newRole;
  },

  updateRole(
    id: string | number,
    data: Partial<{
      name: string;
      description: string;
      color: string;
      modules: string[];
      permissions: string[];
    }>
  ): UsmRole {
    const roleIndex = rolesStore.findIndex(r => String(r.id) === String(id));
    if (roleIndex === -1) {
      throw new Error('Rol no encontrado.');
    }

    const currentRole = rolesStore[roleIndex];
    if (currentRole.isSystemRole && data.name && data.name !== currentRole.name) {
      throw new Error('No se puede cambiar el nombre de un rol de sistema predefinido.');
    }

    let updatedModules = currentRole.modules;
    if (data.modules) {
      updatedModules = data.modules.filter(m => ALL_MODULE_CODES.includes(m));
    }

    let updatedPerms = currentRole.permissions;
    if (data.permissions) {
      updatedPerms = data.permissions.filter(p => ALL_PERMISSION_TOKENS.includes(p));
    }

    const updatedRole: UsmRole = {
      ...currentRole,
      name: data.name ? data.name.trim() : currentRole.name,
      description: data.description !== undefined ? data.description : currentRole.description,
      color: data.color || currentRole.color,
      modules: updatedModules,
      permissions: Array.from(new Set(updatedPerms)),
      updatedAt: new Date().toISOString()
    };

    rolesStore[roleIndex] = updatedRole;
    return updatedRole;
  },

  deleteRole(id: string | number): boolean {
    const role = rolesStore.find(r => String(r.id) === String(id));
    if (!role) {
      throw new Error('Rol no encontrado.');
    }
    if (role.isSystemRole) {
      throw new Error('No es posible eliminar un rol de sistema predefinido.');
    }

    rolesStore = rolesStore.filter(r => String(r.id) !== String(id));
    return true;
  },

  /**
   * Resuelve los claims de módulos y permisos a estampar en el JWT para un usuario.
   * Regla de Negocio:
   * 1. Solo SuperAdmin/isSuperUser recibe acceso global.
   * 2. Los demás usuarios reciben únicamente los módulos asignados directamente.
   */
  resolveUserAccess(user: { role?: string; companyId?: number; isSuperUser?: boolean; modulesExplicitlyAssigned?: boolean; allowedModules?: unknown; modules?: unknown; AllowedModulesJson?: unknown; allowedModuleJson?: unknown; allowedModulesJson?: unknown }): {
    modules: string[];
    permissions: string[];
    allowedModules: string[];
  } {
    const userRole = (user.role || '').trim().toLowerCase();
    const isSuper = !!user.isSuperUser || userRole === 'superadmin';

    // 1. Si es SuperAdmin del sistema global, acceso total irrestricto con wildcard '*'
    if (isSuper) {
      return {
        modules: ['*'],
        permissions: ['*'],
        allowedModules: ['*']
      };
    }

    // 2. Módulos explícitos prevalecen sobre el rol; ["*"] solo si es SuperAdmin, [] es un valor válido.
    const moduleFields: Array<keyof typeof user> = [
      'AllowedModulesJson',
      'allowedModulesJson',
      'allowedModuleJson',
      'allowedModules',
      'modules'
    ];
    const hasModuleFields = user.modulesExplicitlyAssigned !== false &&
      moduleFields.some(key => user[key] !== undefined && user[key] !== null);
    const rawModules = user.modulesExplicitlyAssigned === false
      ? undefined
      : moduleFields.map(key => user[key]).find(value => value !== undefined && value !== null);
    let explicitMods: string[] | null = null;

    if (user.modulesExplicitlyAssigned === true || hasModuleFields) {
      if (typeof rawModules === 'string') {
        const trimmed = rawModules.trim();
        if (trimmed === '*' || trimmed === 'ALL' || trimmed === 'all') {
          explicitMods = isSuper ? ['*'] : [];
        } else {
          try {
            const parsed: unknown = JSON.parse(rawModules);
            explicitMods = Array.isArray(parsed)
              ? (parsed as any[]).map(m => String(m || '').trim()).filter(Boolean)
              : [];
          } catch {
            explicitMods = [];
          }
        }
      } else if (Array.isArray(rawModules)) {
        explicitMods = (rawModules as any[]).map(m => String(m || '').trim()).filter(Boolean);
      } else if (user.modulesExplicitlyAssigned === true) {
        explicitMods = [];
      }
    }

    if (explicitMods !== null) {
      const isWildcard = explicitMods.includes('*') || explicitMods.includes('ALL') || explicitMods.includes('all');
      if (isWildcard) {
        if (isSuper) {
          return {
            modules: ['*'],
            permissions: ['*'],
            allowedModules: ['*']
          };
        }
        // Usuario normal no puede heredar wildcard '*'
        explicitMods = explicitMods.filter(m => m !== '*' && m !== 'ALL' && m !== 'all');
      }

      // Conservar los módulos literales en el orden lógico recibido sin convertir a padres
      const literalMods = [...new Set(explicitMods)];

      const rawExplicitPerms = (user as any).permissions ?? (user as any).Permissions;
      let userPerms: string[] = [];
      if (Array.isArray(rawExplicitPerms) && rawExplicitPerms.length > 0) {
        userPerms = rawExplicitPerms.filter((p): p is string => typeof p === 'string');
      } else {
        userPerms = literalMods.flatMap(m => [
          `${m}:view`, `${m}:create`, `${m}:edit`, `${m}:delete`, `${m}:approve`, `${m}:export`
        ]);
      }

      return {
        modules: literalMods,
        permissions: userPerms,
        allowedModules: literalMods
      };
    }

    // 3. Si no hay módulos explícitos ni asignación, los usuarios normales no reciben módulos automáticos
    return {
      modules: [],
      permissions: [],
      allowedModules: []
    };
  }
};
