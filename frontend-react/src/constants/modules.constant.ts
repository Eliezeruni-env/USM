// ============================================================================
// modules.constant.ts - Catálogo Oficial y Menú Completo de CuadreEnv SaaS
// ============================================================================

export interface SaasMenuItem {
  id: string;
  name: string;
  route: string;
  icon: string;
  moduleCode: string;
  description: string;
  section: string;
}

export interface SaasMenuSection {
  section: string;
  items: SaasMenuItem[];
}

export const CUADRE_ENV_MENU_CATALOG: SaasMenuSection[] = [
  {
    section: "Principal & Métricas",
    items: [
      {
        id: "dashboard",
        name: "Dashboard",
        route: "/dashboard",
        icon: "cil-speedometer",
        moduleCode: "dashboard",
        description: "Tablero general de métricas en vivo y resumen ejecutivo del negocio",
        section: "Principal & Métricas"
      },
      {
        id: "metrics",
        name: "Métricas Globales",
        route: "/metrics",
        icon: "cil-chart-pie",
        moduleCode: "reports",
        description: "Analítica comercial, gráficos de ingresos y rendimiento financiero",
        section: "Principal & Métricas"
      },
      {
        id: "mobile-pos",
        name: "Vista Móvil (PWA)",
        route: "/mobile",
        icon: "cil-devices",
        moduleCode: "sales",
        description: "Terminal móvil ejecutiva y POS táctil para teléfonos y tablets",
        section: "Principal & Métricas"
      }
    ]
  },
  {
    section: "Operaciones Comerciales",
    items: [
      {
        id: "sales",
        name: "Ventas",
        route: "/sales",
        icon: "cil-cart",
        moduleCode: "sales",
        description: "Punto de Venta (POS), registro de ventas, cotizaciones y pedidos",
        section: "Operaciones Comerciales"
      },
      {
        id: "billing",
        name: "Facturación & NCF",
        route: "/billing",
        icon: "cil-notes",
        moduleCode: "billing",
        description: "Emisión de facturas fiscales, control de secuencias NCF (B01, B02, B14, B15)",
        section: "Operaciones Comerciales"
      },
      {
        id: "billing-reports-dgii",
        name: "Reportes DGII (606/607)",
        route: "/billing/reports",
        icon: "cil-file",
        moduleCode: "reports",
        description: "Generación y exportación de formatos tributarios DGII 606 y 607",
        section: "Operaciones Comerciales"
      },
      {
        id: "services",
        name: "Servicios",
        route: "/services",
        icon: "cil-briefcase",
        moduleCode: "sales",
        description: "Catálogo y facturación de servicios profesionales o mano de obra",
        section: "Operaciones Comerciales"
      },
      {
        id: "cash-register",
        name: "Caja",
        route: "/cash-register",
        icon: "cil-calculator",
        moduleCode: "cashregister",
        description: "Apertura de turno, movimientos de efectivo (Cash In/Out) y cuadre de caja",
        section: "Operaciones Comerciales"
      },
      {
        id: "fraud-guardian",
        name: "Auditoría Antirrobo 🛡️",
        route: "/cash-register/fraud-guardian",
        icon: "cil-shield-alt",
        moduleCode: "audit",
        description: "Auditoría en tiempo real de apertura de gaveta sin venta y retiros inusuales",
        section: "Operaciones Comerciales"
      },
      {
        id: "receivables",
        name: "Cobros",
        route: "/receivables",
        icon: "cil-dollar",
        moduleCode: "receivables",
        description: "Cuentas por cobrar a clientes, abonos, pagos parciales y límites de crédito",
        section: "Operaciones Comerciales"
      },
      {
        id: "credit-notes",
        name: "Notas de Crédito",
        route: "/credit-notes",
        icon: "cil-description",
        moduleCode: "billing",
        description: "Devoluciones de mercancía, notas de crédito fiscales y anulaciones",
        section: "Operaciones Comerciales"
      },
      {
        id: "customers",
        name: "Clientes",
        route: "/customers",
        icon: "cil-user",
        moduleCode: "customers",
        description: "Directorio de clientes, RNC/Cédula, contacto y condiciones de pago",
        section: "Operaciones Comerciales"
      }
    ]
  },
  {
    section: "Inventario & Almacenes",
    items: [
      {
        id: "inventory-stock",
        name: "Control de Stock",
        route: "/inventory/stock",
        icon: "cil-storage",
        moduleCode: "inventory",
        description: "Existencias por almacén, alertas de inventario mínimo y rotación",
        section: "Inventario & Almacenes"
      },
      {
        id: "inventory-entries",
        name: "Entradas de Almacén",
        route: "/inventory/entries",
        icon: "cil-arrow-right",
        moduleCode: "inventory",
        description: "Registro de ingresos de mercancía por compras o ajustes",
        section: "Inventario & Almacenes"
      },
      {
        id: "inventory-outlets",
        name: "Salidas de Almacén",
        route: "/inventory/outlets",
        icon: "cil-arrow-left",
        moduleCode: "inventory",
        description: "Mermas, consumos internos y bajas de inventario",
        section: "Inventario & Almacenes"
      },
      {
        id: "inventory-transfers",
        name: "Transferencias",
        route: "/inventory/transfers",
        icon: "cil-swap-horizontal",
        moduleCode: "inventory",
        description: "Traslados de stock entre sucursales o depósitos",
        section: "Inventario & Almacenes"
      },
      {
        id: "inventory-warehouses",
        name: "Almacenes & Depósitos",
        route: "/inventory/warehouses",
        icon: "cil-home",
        moduleCode: "inventory",
        description: "Creación y administración de ubicaciones físicas y bodegas",
        section: "Inventario & Almacenes"
      },
      {
        id: "inventory-manage-requests",
        name: "Autorizaciones / Auditoría",
        route: "/inventory/manage-requests",
        icon: "cil-check-circle",
        moduleCode: "audit",
        description: "Vistos buenos y aprobación de movimientos extraordinarios de almacén",
        section: "Inventario & Almacenes"
      },
      {
        id: "products",
        name: "Catálogo de Productos",
        route: "/products",
        icon: "cil-layers",
        moduleCode: "inventory",
        description: "Maestro de artículos, precios, códigos de barra, costos e ITBIS",
        section: "Inventario & Almacenes"
      },
      {
        id: "products-settings",
        name: "Categorías y Tipos",
        route: "/products/settings",
        icon: "cil-settings",
        moduleCode: "inventory",
        description: "Familias de productos, marcas, unidades de medida y tipos de artículo",
        section: "Inventario & Almacenes"
      }
    ]
  },
  {
    section: "Compras & Proveedores",
    items: [
      {
        id: "purchases-suppliers",
        name: "Proveedores",
        route: "/purchases/suppliers",
        icon: "cil-contact",
        moduleCode: "purchases",
        description: "Registro de suplidores, RNC fiscal y condiciones comerciales",
        section: "Compras & Proveedores"
      },
      {
        id: "purchases-orders",
        name: "Órdenes de Compra",
        route: "/purchases",
        icon: "cil-truck",
        moduleCode: "purchases",
        description: "Creación y seguimiento de órdenes de compra a proveedores",
        section: "Compras & Proveedores"
      },
      {
        id: "purchases-receipts",
        name: "Recepciones de Mercancía",
        route: "/purchases/receipts",
        icon: "cil-task",
        moduleCode: "purchases",
        description: "Recepción física de mercancía contra órdenes de compra",
        section: "Compras & Proveedores"
      },
      {
        id: "payments",
        name: "Pagos a Proveedores",
        route: "/payments",
        icon: "cil-credit-card",
        moduleCode: "purchases",
        description: "Registro de pagos, cuentas por pagar a suplidores y comprobantes de egreso",
        section: "Compras & Proveedores"
      }
    ]
  },
  {
    section: "Administración",
    items: [
      {
        id: "profile",
        name: "Mi Perfil",
        route: "/profile",
        icon: "cil-user",
        moduleCode: "profile",
        description: "Datos de cuenta del usuario, contraseña y preferencias personales",
        section: "Administración"
      },
      {
        id: "users",
        name: "Usuarios y Equipo",
        route: "/users",
        icon: "cil-people",
        moduleCode: "users",
        description: "Creación y administración de empleados asignados al tenant",
        section: "Administración"
      },
      {
        id: "admin-roles",
        name: "Roles y Permisos",
        route: "/admin/roles",
        icon: "cil-shield-alt",
        moduleCode: "admin-roles",
        description: "Configuración de roles y niveles de acceso personalizados",
        section: "Administración"
      },
      {
        id: "admin-roles-matrix",
        name: "Matriz de Permisos",
        route: "/admin/roles/matrix",
        icon: "cil-grid",
        moduleCode: "admin-roles",
        description: "Matriz RBAC granular de permisos por módulo y acción",
        section: "Administración"
      },
      {
        id: "admin-approvals",
        name: "Bandeja de Aprobaciones",
        route: "/admin/approvals",
        icon: "cil-check",
        moduleCode: "admin-approvals",
        description: "Bandeja centralizada de autorizaciones pendientes de supervisión",
        section: "Administración"
      },
      {
        id: "company-settings",
        name: "Configuración de Empresa",
        route: "/company/settings",
        icon: "cil-building",
        moduleCode: "company-settings",
        description: "Datos fiscales de la empresa, RNC, dirección, logo y parámetros de operación",
        section: "Administración"
      }
    ]
  }
];

export const CUADRE_ENV_ALL_ITEMS: SaasMenuItem[] = CUADRE_ENV_MENU_CATALOG.flatMap(s => s.items);

export function resolveMenuItemAssignment(value: unknown): {
  itemIds: string[];
  unsupportedIds: string[];
} {
  let parsed = value;
  if (typeof parsed === 'string') {
    const trimmed = parsed.trim();
    if (trimmed === '*' || trimmed === 'ALL' || trimmed === 'all') {
      return { itemIds: CUADRE_ENV_ALL_ITEMS.map((item) => item.id), unsupportedIds: [] };
    }
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return { itemIds: [], unsupportedIds: ['Asignación JSON inválida'] };
    }
  }
  if (parsed === undefined || parsed === null) return { itemIds: [], unsupportedIds: [] };
  if (parsed === '*' || parsed === 'ALL' || parsed === 'all') {
    return { itemIds: CUADRE_ENV_ALL_ITEMS.map((item) => item.id), unsupportedIds: [] };
  }
  if (!Array.isArray(parsed)) return { itemIds: [], unsupportedIds: ['Asignación con formato inválido'] };

  const storedIds = parsed.filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean);
  const unsupportedIds = parsed.some((item) => typeof item !== 'string')
    ? ['ID de módulo con formato inválido']
    : [];
  if (storedIds.includes('*') || storedIds.includes('ALL') || storedIds.includes('all')) {
    return { itemIds: CUADRE_ENV_ALL_ITEMS.map((item) => item.id), unsupportedIds: [] };
  }

  const allItemIds = new Set(CUADRE_ENV_ALL_ITEMS.map((item) => item.id));
  const itemIds: string[] = [];

  for (const id of storedIds) {
    if (allItemIds.has(id)) {
      itemIds.push(id);
    } else {
      // id no es un item.id directo (ej. 'inventory', 'purchases', etc.)
      const subItemsInModule = CUADRE_ENV_ALL_ITEMS.filter((item) => item.moduleCode === id);
      if (subItemsInModule.length > 0) {
        // Verificar si la lista guardada ya contiene algún ítem específico de este módulo
        const hasSpecificSubItems = storedIds.some((sId) =>
          allItemIds.has(sId) && subItemsInModule.some((sub) => sub.id === sId)
        );
        // Solo expandir a todos los ítems si la asignación no tenía submódulos específicos (legacy)
        if (!hasSpecificSubItems) {
          itemIds.push(...subItemsInModule.map((item) => item.id));
        }
      } else if (id === 'company' || id === 'empresa' || id === 'administration' || id === 'admin') {
        // Manejo legacy para 'company' / 'administration':
        // Solo expandir si la lista guardada contiene ÚNICAMENTE códigos legacy y ningún módulo granular seleccionado.
        const isOnlyLegacyAdmin = storedIds.every((s) =>
          ['company', 'empresa', 'administration', 'admin'].includes(s.toLowerCase())
        );
        if (isOnlyLegacyAdmin) {
          const adminSubIds = ['users', 'admin-roles', 'admin-roles-matrix', 'admin-approvals', 'company-settings', 'profile'];
          itemIds.push(...adminSubIds);
        }
      } else {
        unsupportedIds.push(id);
      }
    }
  }

  return {
    itemIds: Array.from(new Set(itemIds)),
    unsupportedIds: Array.from(new Set(unsupportedIds)),
  };
}

// Módulos sugeridos por rol predeterminado
export const DEFAULT_ROLE_MODULES: Record<string, string[]> = {
  SuperAdmin: CUADRE_ENV_ALL_ITEMS.map((item) => item.id),
  Admin: CUADRE_ENV_ALL_ITEMS.map((item) => item.id),
  Supervisor: [
    'dashboard', 'metrics', 'sales', 'billing', 'cash-register', 'fraud-guardian',
    'receivables', 'customers', 'inventory-stock', 'inventory-entries', 'inventory-outlets',
    'inventory-transfers', 'inventory-warehouses', 'inventory-manage-requests', 'products',
    'purchases-suppliers', 'purchases-orders', 'purchases-receipts', 'profile', 'admin-approvals'
  ],
  Cajero: [
    'dashboard', 'sales', 'billing', 'services', 'cash-register', 'receivables',
    'credit-notes', 'customers', 'products', 'profile'
  ],
  Vendedor: [
    'dashboard', 'sales', 'mobile-pos', 'services', 'customers', 'products',
    'inventory-stock', 'profile'
  ]
};
