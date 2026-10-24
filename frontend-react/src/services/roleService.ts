// ============================================================================
// roleService.ts - Servicio de Roles y Módulos Canónicos para Frontend USM
// CuadreEnv USM - Unified SaaS & User Management Platform
// ============================================================================

import api from './api';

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
  companyId: number;
  companyName?: string;
  name: string;
  description: string;
  color: string;
  isSystemRole?: boolean;
  isSystem?: boolean;
  userCount?: number;
  modules: string[];
  permissions: string[];
  createdAt?: string;
  updatedAt?: string;
}

export const CANONICAL_MODULES: CanonicalModule[] = [
  {
    code: 'dashboard',
    name: 'Dashboard / Inicio',
    description: 'Vista principal de indicadores clave y métricas rápidas',
    frontendRoutes: ['/dashboard'],
    actions: ['view'],
    displayOrder: 1
  },
  {
    code: 'reports',
    name: 'Métricas & Reportes DGII',
    description: 'Métricas, Gráficos & Reportes DGII (606/607)',
    frontendRoutes: ['/metrics', '/billing/reports'],
    actions: ['view', 'export'],
    displayOrder: 2
  },
  {
    code: 'sales',
    name: 'Ventas & POS',
    description: 'Ventas & POS, facturación rápida y terminales móviles',
    frontendRoutes: ['/sales', '/sales/quick-sale', '/mobile', '/services'],
    actions: ['view', 'create', 'edit', 'delete', 'export'],
    displayOrder: 3
  },
  {
    code: 'sales.corporate',
    name: 'Ventas Corporativas & Líneas de Crédito',
    description: 'Gestión de clientes empresa con RNC fiscal, límites de crédito, plazos y NCF B01',
    frontendRoutes: ['/sales/corporate', '/sales/corporate-orders'],
    actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'],
    displayOrder: 4
  },
  {
    code: 'sales.distribution',
    name: 'Rutas de Distribución y Venta al Paso',
    description: 'Despacho de camiones de reparto, hojas de carga, ventas itinerantes y liquidación a caja',
    frontendRoutes: ['/sales/distribution', '/sales/routes'],
    actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'],
    displayOrder: 5
  },
  {
    code: 'products.detail_sales',
    name: 'Venta Fraccionada y Menudeo en POS',
    description: 'Habilita despacho por pesos en dinero o fracciones de medida desde sacos y empaques grandes',
    frontendRoutes: ['/pos', '/sales/quick-sale', '/products/detail-sales'],
    actions: ['view', 'create', 'edit'],
    displayOrder: 6
  },
  {
    code: 'billing',
    name: 'Facturación, NCF & Notas de Crédito',
    description: 'Facturación, NCF & Notas de Crédito',
    frontendRoutes: ['/billing', '/credit-notes'],
    actions: ['view', 'create', 'edit', 'delete', 'export'],
    displayOrder: 4
  },
  {
    code: 'cashregister',
    name: 'Caja Registradora & Turnos',
    description: 'Caja Registradora & Turnos, arqueo ciego y cierres Z',
    frontendRoutes: ['/cash-register'],
    actions: ['view', 'create', 'edit', 'approve'],
    displayOrder: 5
  },
  {
    code: 'receivables',
    name: 'Cuentas por Cobrar',
    description: 'Cuentas por Cobrar y balance de antigüedad',
    frontendRoutes: ['/receivables'],
    actions: ['view', 'create', 'edit', 'delete', 'export'],
    displayOrder: 6
  },
  {
    code: 'customers',
    name: 'Clientes & CRM',
    description: 'Clientes & CRM y gestión de fidelización',
    frontendRoutes: ['/customers'],
    actions: ['view', 'create', 'edit', 'delete', 'export'],
    displayOrder: 7
  },
  {
    code: 'inventory',
    name: 'Inventario, Stock & Almacenes',
    description: 'Inventario, Stock, Entradas, Salidas & Productos',
    frontendRoutes: [
      '/inventory/stock',
      '/inventory/entries',
      '/inventory/outlets',
      '/inventory/transfers',
      '/inventory/warehouses',
      '/products',
      '/products/settings'
    ],
    actions: ['view', 'create', 'edit', 'delete', 'export'],
    displayOrder: 8
  },
  {
    code: 'inventory-entries',
    name: 'Entradas de Almacén (Manuales)',
    description: 'Registro e ingreso manual directo de existencias a almacén',
    frontendRoutes: ['/inventory/entries', '/inventory/entries/create'],
    actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'],
    displayOrder: 9
  },
  {
    code: 'purchases',
    name: 'Compras, Proveedores & Pagos',
    description: 'Compras, Proveedores, Recepciones & Pagos',
    frontendRoutes: ['/purchases', '/purchases/suppliers', '/purchases/receipts', '/payments'],
    actions: ['view', 'create', 'edit', 'delete', 'export'],
    displayOrder: 10
  },
  {
    code: 'purchases-receipts',
    name: 'Recepciones de Mercancía (Órdenes de Compra)',
    description: 'Recepción y verificación física de mercancía contra órdenes de compra',
    frontendRoutes: ['/purchases/receipts', '/purchases/receipts/create'],
    actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'],
    displayOrder: 11
  },
  {
    code: 'audit',
    name: 'Auditoría, Antirrobo & Aprobaciones',
    description: 'Auditoría, Antirrobo (Fraud Guardian) & Bandeja de Aprobaciones',
    frontendRoutes: ['/cash-register/fraud-guardian', '/inventory/manage-requests', '/admin/approvals'],
    actions: ['view', 'approve', 'export'],
    displayOrder: 10
  },
  {
    code: 'users',
    name: 'Usuarios & Equipo',
    description: 'Gestión y administración de cuentas de empleados asignados al tenant',
    frontendRoutes: ['/users'],
    actions: ['view', 'create', 'edit', 'delete'],
    displayOrder: 11
  },
  {
    code: 'admin-roles',
    name: 'Roles & Permisos',
    description: 'Configuración y parametrización de roles y matriz de permisos por perfil',
    frontendRoutes: ['/admin/roles', '/admin/roles/matrix'],
    actions: ['view', 'create', 'edit', 'delete'],
    displayOrder: 12
  },
  {
    code: 'company-settings',
    name: 'Configuración de Empresa',
    description: 'Parámetros fiscales, RNC, nombre comercial, comprobantes y preferencias',
    frontendRoutes: ['/company/settings'],
    actions: ['view', 'edit'],
    displayOrder: 13
  },
  {
    code: 'company',
    name: 'Administración Global (Legacy)',
    description: 'Acceso total administrativo de empresa',
    frontendRoutes: ['/users', '/admin/roles', '/admin/roles/matrix', '/company/settings'],
    actions: ['view', 'create', 'edit', 'delete'],
    displayOrder: 14
  }
];

export const GRANULAR_OPERATION_PERMISSIONS: CanonicalPermission[] = [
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

export const CANONICAL_PERMISSIONS: CanonicalPermission[] = [
  ...CANONICAL_MODULES.flatMap(mod =>
    mod.actions.map(action => ({
      id: `${mod.code}:${action}`,
      moduleCode: mod.code,
      action,
      token: `${mod.code}:${action}`,
      description: `Acción '${action}' en módulo '${mod.name}'`
    }))
  ),
  ...GRANULAR_OPERATION_PERMISSIONS
];

export const roleService = {
  getCanonicalModules(): CanonicalModule[] {
    return CANONICAL_MODULES;
  },

  getCanonicalPermissions(): CanonicalPermission[] {
    return CANONICAL_PERMISSIONS;
  },

  async fetchModules(): Promise<{ modules: CanonicalModule[]; permissions: CanonicalPermission[] }> {
    try {
      const res = await api.get('/roles/modules');
      if (res.data?.modules) {
        return {
          modules: res.data.modules,
          permissions: res.data.permissions || CANONICAL_PERMISSIONS
        };
      }
    } catch (_) {}
    return {
      modules: CANONICAL_MODULES,
      permissions: CANONICAL_PERMISSIONS
    };
  },

  async getRoles(companyId?: number): Promise<UsmRole[]> {
    try {
      const params = companyId ? { companyId } : {};
      const res = await api.get('/roles', { params });
      if (Array.isArray(res.data?.data)) {
        return res.data.data;
      }
      if (Array.isArray(res.data)) {
        return res.data;
      }
    } catch (_) {}

    // Fallback local desde localStorage
    const saved = localStorage.getItem('cuadreenv_roles_store_v2');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          if (!companyId) return parsed;
          return parsed.filter((r: UsmRole) => r.companyId === 0 || r.companyId === companyId);
        }
      } catch (_) {}
    }

    return [];
  },

  async createRole(roleData: {
    name: string;
    description?: string;
    color?: string;
    companyId: number;
    companyName?: string;
    modules: string[];
    permissions?: string[];
  }): Promise<UsmRole> {
    try {
      const res = await api.post('/roles', roleData);
      if (res.data?.data) {
        return res.data.data;
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message;
      throw new Error(msg || 'Error al crear el rol');
    }

    throw new Error('No se pudo crear el rol');
  },

  async updateRole(
    id: string | number,
    roleData: Partial<{
      name: string;
      description: string;
      color: string;
      modules: string[];
      permissions: string[];
    }>
  ): Promise<UsmRole> {
    try {
      const res = await api.put(`/roles/${id}`, roleData);
      if (res.data?.data) {
        return res.data.data;
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message;
      throw new Error(msg || 'Error al actualizar el rol');
    }

    throw new Error('No se pudo actualizar el rol');
  },

  async deleteRole(id: string | number): Promise<boolean> {
    try {
      await api.delete(`/roles/${id}`);
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message;
      throw new Error(msg || 'Error al eliminar el rol');
    }
  }
};

export default roleService;
