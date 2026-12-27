// ============================================================================
// rbac.service.ts - Catálogo Canónico RBAC, Roles Multi-Tenant y Módulos
// CuadreEnv USM - Unified SaaS & User Management Platform
// ============================================================================

import { SAAS_MODULES, SaasModule } from '../constants/modules.constant';
import { getDbPool } from './db.service';
import { logger } from '../utils/logger';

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

// Permisos Granulares Oficiales de POS, Facturación Móvil PWA y Operaciones de Caja
export const GRANULAR_OPERATION_PERMISSIONS: CanonicalPermission[] = [
  // POS y PWA
  {
    id: 'pos.access',
    moduleCode: 'sales',
    action: 'view',
    token: 'pos.access',
    description: 'Permiso base para abrir el módulo de punto de venta (POS)'
  },
  {
    id: 'pos.pwa.access',
    moduleCode: 'sales',
    action: 'view',
    token: 'pos.pwa.access',
    description: 'Autorización para usar la interfaz táctil/móvil PWA para dueños y cajeros en ruta'
  },
  {
    id: 'pos.services.bill',
    moduleCode: 'sales',
    action: 'create',
    token: 'pos.services.bill',
    description: 'Autorización para facturar servicios desde el POS'
  },
  {
    id: 'services.create_quick',
    moduleCode: 'sales',
    action: 'create',
    token: 'services.create_quick',
    description: 'Permiso para registrar nuevos servicios express directamente desde la venta'
  },
  // Caja Registradora
  {
    id: 'cash_register.open',
    moduleCode: 'cashregister',
    action: 'create',
    token: 'cash_register.open',
    description: 'Apertura de turno de caja registradora'
  },
  {
    id: 'cash_register.close',
    moduleCode: 'cashregister',
    action: 'edit',
    token: 'cash_register.close',
    description: 'Realizar arqueo y cierre de turno de caja'
  },
  {
    id: 'cash_register.movements',
    moduleCode: 'cashregister',
    action: 'create',
    token: 'cash_register.movements',
    description: 'Registrar movimientos de efectivo (entradas y retiros de caja)'
  },
  {
    id: 'cash_register.supervisor_auth',
    moduleCode: 'cashregister',
    action: 'approve',
    token: 'cash_register.supervisor_auth',
    description: 'Capacidad de validar con PIN o credencial un arqueo fuera de tolerancia'
  },
  // Operaciones de Anulación / Auditoría
  {
    id: 'operations.void',
    moduleCode: 'sales',
    action: 'delete',
    token: 'operations.void',
    description: 'Anulación de transacciones, facturas y operaciones pendientes'
  },
  {
    id: 'sales.void',
    moduleCode: 'sales',
    action: 'delete',
    token: 'sales.void',
    description: 'Anulación de órdenes de venta y comprobantes pendientes'
  },
  // Ventas Corporativas B2B (sales.corporate)
  {
    id: 'corporate.read',
    moduleCode: 'sales.corporate',
    action: 'view',
    token: 'corporate.read',
    description: 'Consultar cartera corporativa y estados de cuenta'
  },
  {
    id: 'corporate.write',
    moduleCode: 'sales.corporate',
    action: 'create',
    token: 'corporate.write',
    description: 'Crear órdenes comerciales y asignar límites de crédito'
  },
  {
    id: 'corporate.approve_credit',
    moduleCode: 'sales.corporate',
    action: 'approve',
    token: 'corporate.approve_credit',
    description: 'Autorizar despacho cuando excede el límite de crédito'
  },
  // Rutas de Distribución y Venta al Paso (sales.distribution)
  {
    id: 'distribution.manifest',
    moduleCode: 'sales.distribution',
    action: 'create',
    token: 'distribution.manifest',
    description: 'Crear y cargar hojas de despacho a camiones'
  },
  {
    id: 'distribution.sell',
    moduleCode: 'sales.distribution',
    action: 'create',
    token: 'distribution.sell',
    description: 'Registrar ventas en calle desde el vehículo'
  },
  {
    id: 'distribution.liquidate',
    moduleCode: 'sales.distribution',
    action: 'edit',
    token: 'distribution.liquidate',
    description: 'Liquidar chofer/surtidor y cuadrar efectivo con la caja registradora activa'
  },
  // Venta Fraccionada y Menudeo en POS (products.detail_sales)
  {
    id: 'products.detail_sales',
    moduleCode: 'products.detail_sales',
    action: 'view',
    token: 'products.detail_sales',
    description: 'Acceso a venta al detalle y despacho por fracciones en POS'
  },
  {
    id: 'detail_sales.fractional',
    moduleCode: 'products.detail_sales',
    action: 'create',
    token: 'detail_sales.fractional',
    description: 'Despacho por montos fijos en dinero o fracciones de peso/volumen'
  }
];

// Generar lista exhaustiva de todos los tokens de permisos canónicos
export const CANONICAL_PERMISSIONS: CanonicalPermission[] = [
  ...CANONICAL_MODULES.flatMap(mod =>
    mod.actions.map(action => ({
      id: `${mod.code}:${action}`,
      moduleCode: mod.code,
      action,
      token: `${mod.code}:${action}`,
      description: `Permiso para acción '${action}' en módulo '${mod.name}'`
    }))
  ),
  ...GRANULAR_OPERATION_PERMISSIONS
];

export const ALL_PERMISSION_TOKENS = Array.from(new Set(CANONICAL_PERMISSIONS.map(p => p.token)));
export const ALL_MODULE_CODES = CANONICAL_MODULES.map(m => m.code);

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
      'pos.access',
      'pos.pwa.access',
      'pos.services.bill',
      'services.create_quick',
      'cash_register.open',
      'cash_register.close',
      'cash_register.movements',
      'cash_register.supervisor_auth',
      'operations.void',
      'sales.void',
      'dashboard:view',
      'sales:view', 'sales:create', 'sales:edit', 'sales:delete', 'sales:export',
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
    modules: ['dashboard', 'sales', 'cashregister', 'customers', 'products.detail_sales'],
    permissions: [
      'pos.access',
      'pos.pwa.access',
      'pos.services.bill',
      'cash_register.open',
      'cash_register.close',
      'cash_register.movements',
      'sales:view',
      'sales:create',
      'cashregister:view',
      'cashregister:create',
      'customers:view',
      'products.detail_sales',
      'detail_sales.fractional',
      'products.detail_sales:view',
      'products.detail_sales:create'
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
    modules: ['dashboard', 'sales', 'cashregister', 'customers', 'products.detail_sales'],
    permissions: [
      'pos.access',
      'pos.pwa.access',
      'pos.services.bill',
      'cash_register.open',
      'cash_register.close',
      'cash_register.movements',
      'sales:view',
      'sales:create',
      'cashregister:view',
      'cashregister:create',
      'customers:view',
      'products.detail_sales',
      'detail_sales.fractional',
      'products.detail_sales:view',
      'products.detail_sales:create'
    ],
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 7,
    companyId: 0,
    name: 'Surtidor / Chofer de Reparto',
    description: 'Acceso exclusivo a la interfaz de su ruta asignada para registrar ventas y liquidar el camión al regresar a base',
    color: '#D97706',
    isSystemRole: true,
    userCount: 4,
    modules: ['sales.distribution'],
    permissions: [
      'sales.distribution:view',
      'sales.distribution:create',
      'sales.distribution:edit',
      'distribution.manifest',
      'distribution.sell',
      'distribution.liquidate'
    ],
    createdAt: '2026-03-01T00:00:00.000Z'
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
  async hydrateFromDb(): Promise<void> {
    try {
      const pool = await getDbPool();
      const res = await pool.query('SELECT * FROM usm_roles ORDER BY id ASC');
      for (const row of res.rows) {
        const persisted: UsmRole = {
          id: Number(row.id),
          companyId: Number(row.company_id || 0),
          companyName: row.company_name || undefined,
          name: String(row.name),
          description: String(row.description || ''),
          color: String(row.color || '#4B3FDE'),
          isSystemRole: Boolean(row.is_system_role),
          userCount: 0,
          modules: Array.isArray(row.modules_json) ? row.modules_json : [],
          permissions: Array.isArray(row.permissions_json) ? row.permissions_json : [],
          createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
          updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined
        };
        const idx = rolesStore.findIndex(
          (r) => String(r.id) === String(persisted.id) || (r.companyId === persisted.companyId && r.name.toLowerCase() === persisted.name.toLowerCase())
        );
        if (idx >= 0) {
          rolesStore[idx] = persisted;
        } else {
          rolesStore.push(persisted);
        }
        if (typeof persisted.id === 'number' && persisted.id >= nextRoleId) {
          nextRoleId = persisted.id + 1;
        }
      }
    } catch (err: any) {
      logger.warn({ err: err.message }, '[RbacService] Error hidratando roles desde PostgreSQL');
    }
  },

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
    void getDbPool()
      .then((pool) =>
        pool.query(
          `INSERT INTO usm_roles (company_id, company_name, name, description, color, is_system_role, modules_json, permissions_json)
           VALUES ($1, $2, $3, $4, $5, false, $6::jsonb, $7::jsonb)
           ON CONFLICT (company_id, name) DO UPDATE
             SET description = EXCLUDED.description,
                 color = EXCLUDED.color,
                 modules_json = EXCLUDED.modules_json,
                 permissions_json = EXCLUDED.permissions_json,
                 updated_at = NOW()
           RETURNING id`,
          [newRole.companyId, newRole.companyName || null, newRole.name, newRole.description, newRole.color, JSON.stringify(newRole.modules), JSON.stringify(newRole.permissions)]
        )
      )
      .then((res) => {
        if (res.rows[0]?.id) newRole.id = Number(res.rows[0].id);
      })
      .catch((err: any) => logger.warn({ err: err.message }, '[RbacService] No se pudo persistir rol creado'));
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
    void getDbPool()
      .then((pool) =>
        pool.query(
          `INSERT INTO usm_roles (company_id, company_name, name, description, color, is_system_role, modules_json, permissions_json)
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb)
           ON CONFLICT (company_id, name) DO UPDATE
             SET description = EXCLUDED.description,
                 color = EXCLUDED.color,
                 modules_json = EXCLUDED.modules_json,
                 permissions_json = EXCLUDED.permissions_json,
                 updated_at = NOW()`,
          [updatedRole.companyId, updatedRole.companyName || null, updatedRole.name, updatedRole.description, updatedRole.color, updatedRole.isSystemRole, JSON.stringify(updatedRole.modules), JSON.stringify(updatedRole.permissions)]
        )
      )
      .catch((err: any) => logger.warn({ err: err.message }, '[RbacService] No se pudo persistir rol actualizado'));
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
    void getDbPool()
      .then((pool) =>
        pool.query('DELETE FROM usm_roles WHERE id = $1 OR (company_id = $2 AND LOWER(name) = LOWER($3))', [
          Number.isFinite(Number(id)) ? Number(id) : -1,
          role.companyId,
          role.name
        ])
      )
      .catch((err: any) => logger.warn({ err: err.message }, '[RbacService] No se pudo eliminar rol en PostgreSQL'));
    return true;
  },

  /**
   * Resuelve los claims de módulos y permisos a estampar en el JWT para un usuario.
   * Regla de Negocio:
   * 1. Solo SuperAdmin/isSuperUser recibe acceso global.
   * 2. Los demás usuarios reciben únicamente los módulos asignados directamente.
   */
  resolveUserAccess(user: {
    role?: string;
    companyId?: number;
    isSuperUser?: boolean;
    canCreateEmployees?: boolean;
    CanCreateEmployees?: boolean | number;
    modulesExplicitlyAssigned?: boolean;
    allowedModules?: unknown;
    modules?: unknown;
    AllowedModulesJson?: unknown;
    allowedModuleJson?: unknown;
    allowedModulesJson?: unknown;
    permissions?: unknown;
    Permissions?: unknown;
    PermissionsJson?: unknown;
  }): {
    modules: string[];
    permissions: string[];
    allowedModules: string[];
    canCreateEmployees: boolean;
  } {
    const userRole = (user.role || '').trim().toLowerCase();
    const isSuper = !!user.isSuperUser || userRole === 'superadmin';
    const canCreateEmployees = user.canCreateEmployees !== undefined
      ? Boolean(user.canCreateEmployees)
      : (user.CanCreateEmployees !== undefined ? Boolean(user.CanCreateEmployees) : true);

    // 1. Módulos explícitos prevalecen sobre el rol; [] es un valor válido (módulos retirados)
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
          explicitMods = ['*'];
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

    // 2. Si no hay módulos explícitos y es SuperAdmin, acceso total irrestricto '*'
    if (explicitMods === null && isSuper) {
      return {
        modules: ['*'],
        permissions: ['*'],
        allowedModules: ['*'],
        canCreateEmployees: true
      };
    }

    if (explicitMods !== null) {
      const isWildcard = explicitMods.includes('*') || explicitMods.includes('ALL') || explicitMods.includes('all');
      if (isWildcard) {
        return {
          modules: ['*'],
          permissions: ['*'],
          allowedModules: ['*'],
          canCreateEmployees: isSuper ? true : canCreateEmployees
        };
      }

      // Si el usuario tiene prohibido crear empleados (Usuario Único), retirar el módulo de 'users'
      if (!canCreateEmployees) {
        explicitMods = explicitMods.filter(m => m !== 'users');
      }

      // Conservar los módulos literales en el orden lógico recibido
      const literalMods = [...new Set(explicitMods)];

      // Si todos los módulos fueron ocultados intencionalmente ([]), NO asignar permisos de módulos
      if (literalMods.length === 0) {
        return {
          modules: [],
          permissions: [],
          allowedModules: [],
          canCreateEmployees
        };
      }

      // Resolver permisos granulares (PermissionsJson / permissions)
      const rawExplicitPerms = (user as any).permissions ?? (user as any).Permissions ?? (user as any).PermissionsJson;
      let userPerms: string[] = [];
      if (typeof rawExplicitPerms === 'string') {
        try {
          const parsed = JSON.parse(rawExplicitPerms);
          if (Array.isArray(parsed)) {
            userPerms = parsed.filter((p): p is string => typeof p === 'string');
          }
        } catch (_) {}
      } else if (Array.isArray(rawExplicitPerms) && rawExplicitPerms.length > 0) {
        userPerms = rawExplicitPerms.filter((p): p is string => typeof p === 'string');
      }

      // Si no vinieron permisos granulares explícitos, derivar de las operaciones de los módulos activos
      if (userPerms.length === 0) {
        userPerms = literalMods.flatMap(m => [
          `${m}:view`, `${m}:create`, `${m}:edit`, `${m}:delete`, `${m}:approve`, `${m}:export`
        ]);
      }

      // Enriquecer automáticamente con permisos operacionales según rol, PERO SOLO para los módulos activos
      const isCashierRole = userRole.includes('cajer') || userRole.includes('cashier');
      const isSupervisorRole = userRole.includes('supervis');
      const isAdminOrOwnerRole = userRole.includes('admin') || userRole.includes('owner') || userRole.includes('propietari');

      const hasExplicitPerms = Array.isArray(rawExplicitPerms) ? rawExplicitPerms.length > 0 : Boolean(rawExplicitPerms);
      if (!hasExplicitPerms && isAdminOrOwnerRole) {
        // Enriquecer únicamente para los módulos que el usuario realmente tiene permitidos
        const activeModulePrefixes = new Set(literalMods.map(m => m.toLowerCase().replace(/[-_]/g, '')));
        const allowedRoleTokens = ALL_PERMISSION_TOKENS.filter(token => {
          const tokenMod = token.split('.')[0].toLowerCase().replace(/[-_]/g, '');
          return activeModulePrefixes.has(tokenMod) || tokenMod === 'profile';
        });
        userPerms.push(...allowedRoleTokens);
      } else {
        if (isCashierRole || literalMods.includes('sales') || literalMods.includes('cashregister')) {
          userPerms.push(
            'pos.access',
            'pos.pwa.access',
            'pos.services.bill',
            'cash_register.open',
            'cash_register.close',
            'cash_register.movements'
          );
        }
        if (isCashierRole || literalMods.includes('products.detail_sales')) {
          userPerms.push(
            'products.detail_sales',
            'detail_sales.fractional',
            'products.detail_sales:view',
            'products.detail_sales:create'
          );
        }
        const isDriverRole = userRole.includes('surtidor') || userRole.includes('chofer') || userRole.includes('reparto');
        if (isDriverRole || literalMods.includes('sales.distribution')) {
          userPerms.push(
            'distribution.manifest',
            'distribution.sell',
            'distribution.liquidate',
            'sales.distribution:view',
            'sales.distribution:create',
            'sales.distribution:edit'
          );
        }
        if (literalMods.includes('sales.corporate')) {
          userPerms.push(
            'corporate.read',
            'corporate.write',
            'corporate.approve_credit',
            'sales.corporate:view',
            'sales.corporate:create',
            'sales.corporate:edit'
          );
        }
        if (isSupervisorRole) {
          userPerms.push(
            'pos.access',
            'pos.pwa.access',
            'pos.services.bill',
            'services.create_quick',
            'cash_register.open',
            'cash_register.close',
            'cash_register.movements',
            'cash_register.supervisor_auth',
            'operations.void',
            'sales.void',
            'corporate.read',
            'corporate.write',
            'distribution.manifest',
            'distribution.sell',
            'distribution.liquidate',
            'products.detail_sales',
            'detail_sales.fractional'
          );
        }
      }

      // Restricción de Usuario Único (Sin empleados)
      if (!canCreateEmployees) {
        userPerms = userPerms.filter(p =>
          !p.startsWith('users:') &&
          p !== 'employees.create' &&
          p !== 'users.create' &&
          p !== 'users.manage' &&
          p !== 'users.manage_company_staff'
        );
      } else {
        // Negocio con empleados: asegurar claim de creación de personal si tiene módulo users
        if (literalMods.includes('users')) {
          userPerms.push('employees.create', 'users.create', 'users:view', 'users:create', 'users:edit');
        }
      }

      const deduplicatedPerms = Array.from(new Set(userPerms));

      return {
        modules: literalMods,
        permissions: deduplicatedPerms,
        allowedModules: literalMods,
        canCreateEmployees
      };
    }

    // 3. Si no hay módulos explícitos ni asignación, los usuarios normales no reciben módulos automáticos
    return {
      modules: [],
      permissions: [],
      allowedModules: [],
      canCreateEmployees
    };
  }
};
