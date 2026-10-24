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
      },
      {
        id: "sales-corporate",
        name: "Ventas Corporativas & Líneas de Crédito",
        route: "/sales/corporate",
        icon: "cil-briefcase",
        moduleCode: "sales.corporate",
        description: "Gestión de clientes empresa con RNC fiscal, límites de crédito, plazos a 15/30/60 días y facturas NCF B01",
        section: "Operaciones Comerciales"
      },
      {
        id: "sales-distribution",
        name: "Rutas de Distribución y Venta al Paso",
        route: "/sales/distribution",
        icon: "cil-truck",
        moduleCode: "sales.distribution",
        description: "Despacho de camiones de reparto, hojas de carga, ventas itinerantes a colmados y liquidación a caja",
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
      },
      {
        id: "products-detail-sales",
        name: "Venta Fraccionada y Menudeo en POS",
        route: "/products/detail-sales",
        icon: "cil-balance-scale",
        moduleCode: "products.detail_sales",
        description: "Despacho por valor en dinero (RD$ 10, RD$ 25, RD$ 50) o por fracciones de medida (libras, kilos)",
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
        // Expandir a todos los submódulos de administración a menos que la asignación ya contenga submódulos específicos de administración.
        const adminSubIds = ['users', 'admin-roles', 'admin-roles-matrix', 'admin-approvals', 'company-settings', 'profile'];
        const hasSpecificAdminSubItems = storedIds.some((sId) => adminSubIds.includes(sId));
        if (!hasSpecificAdminSubItems) {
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
  CompanyAdmin: CUADRE_ENV_ALL_ITEMS.map((item) => item.id),
  Supervisor: [
    'dashboard', 'metrics', 'mobile-pos', 'sales', 'sales-corporate', 'billing', 'cash-register', 'fraud-guardian',
    'receivables', 'customers', 'inventory-stock', 'inventory-entries', 'inventory-outlets',
    'inventory-transfers', 'inventory-warehouses', 'inventory-manage-requests', 'products', 'products-detail-sales',
    'purchases-suppliers', 'purchases-orders', 'purchases-receipts', 'profile', 'admin-approvals'
  ],
  Cajero: [
    'dashboard', 'sales', 'mobile-pos', 'billing', 'services', 'cash-register', 'receivables',
    'credit-notes', 'customers', 'products', 'products-detail-sales', 'profile'
  ],
  Vendedor: [
    'dashboard', 'sales', 'mobile-pos', 'services', 'customers', 'products', 'products-detail-sales',
    'inventory-stock', 'profile'
  ],
  'Surtidor / Chofer de Reparto': [
    'sales-distribution', 'profile'
  ]
};

// ============================================================================
// Plantillas de Módulos (Presets / Planes de Licenciamiento SaaS)
// ============================================================================
export interface ModulePreset {
  id: string;
  name: string;
  badge: string;
  tagline: string;
  description: string;
  color: string;
  bg: string;
  border: string;
  moduleIds: string[];
}

export const CUADRE_ENV_PRESETS: ModulePreset[] = [
  {
    id: 'kiosk',
    name: 'Plan Básico / Kiosco',
    badge: '🏪 Básico POS',
    tagline: 'Facturación directa y caja',
    description: 'Punto de venta táctil/móvil, registro de ventas, facturación con NCF y control de caja.',
    color: '#0284C7',
    bg: '#F0F9FF',
    border: '#BAE6FD',
    moduleIds: [
      'dashboard', 'mobile-pos', 'sales', 'billing', 'cash-register', 'customers', 'profile'
    ]
  },
  {
    id: 'standard',
    name: 'Plan Estándar Comercial',
    badge: '🛒 Comercial',
    tagline: 'Ventas, reportes y clientes',
    description: 'Ventas completas, caja, reportes DGII (606/607), cuentas por cobrar, clientes y catálogo de productos.',
    color: '#16A34A',
    bg: '#F0FDF4',
    border: '#BBF7D0',
    moduleIds: [
      'dashboard', 'metrics', 'mobile-pos', 'sales', 'billing', 'billing-reports-dgii', 'services',
      'cash-register', 'receivables', 'credit-notes', 'customers', 'products', 'profile'
    ]
  },
  {
    id: 'inventory',
    name: 'Plan Inventario & Almacenes',
    badge: '📦 Inventario',
    tagline: 'Stock, depósitos y compras',
    description: 'Comercial + control integral de stock, depósitos, mermas, traslados, órdenes de compra y recepciones.',
    color: '#D97706',
    bg: '#FFFBEB',
    border: '#FDE68A',
    moduleIds: [
      'dashboard', 'metrics', 'mobile-pos', 'sales', 'billing', 'billing-reports-dgii', 'services',
      'cash-register', 'receivables', 'credit-notes', 'customers',
      'inventory-stock', 'inventory-entries', 'inventory-outlets', 'inventory-transfers', 'inventory-warehouses',
      'products', 'products-settings',
      'purchases-suppliers', 'purchases-orders', 'purchases-receipts', 'payments',
      'company-settings', 'profile'
    ]
  },
  {
    id: 'retail',
    name: 'Plan Retail & Equipo',
    badge: '🏬 Retail',
    tagline: 'Operaciones + Equipo y Roles',
    description: 'Operaciones comerciales, almacenes, compras a suplidores y administración de equipo/roles.',
    color: '#4F46E5',
    bg: '#EEF2FF',
    border: '#C7D2FE',
    moduleIds: [
      'dashboard', 'metrics', 'mobile-pos', 'sales', 'sales-corporate', 'sales-distribution', 'billing', 'billing-reports-dgii', 'services',
      'cash-register', 'receivables', 'credit-notes', 'customers',
      'inventory-stock', 'inventory-entries', 'inventory-outlets', 'inventory-transfers', 'inventory-warehouses', 'inventory-manage-requests',
      'products', 'products-settings', 'products-detail-sales',
      'purchases-suppliers', 'purchases-orders', 'purchases-receipts', 'payments',
      'users', 'admin-roles', 'admin-roles-matrix', 'admin-approvals', 'company-settings', 'profile'
    ]
  },
  {
    id: 'distribution-b2b',
    name: 'Plan Corporativo & Rutas de Distribución',
    badge: '🚚 Distribución B2B',
    tagline: 'Rutas de reparto y crédito corporativo',
    description: 'Gestión de clientes corporativos con RNC, límites de crédito, plazos a 15/30/60 días, hojas de despacho a camiones y liquidación a caja de surtidores.',
    color: '#0891B2',
    bg: '#ECFEFF',
    border: '#A5F3FC',
    moduleIds: [
      'dashboard', 'sales', 'sales-corporate', 'sales-distribution', 'billing',
      'inventory-stock', 'cash-register', 'receivables', 'customers', 'products', 'products-detail-sales', 'profile'
    ]
  },
  {
    id: 'enterprise',
    name: 'Plan Full Enterprise (Todos)',
    badge: '👑 Total',
    tagline: 'Todos los módulos + B2B + Rutas + Antirrobo',
    description: 'Acceso irrestricto a todos los módulos de la plataforma, incluyendo Ventas Corporativas B2B, Rutas de Distribución y Auditoría Antirrobo Fraud Guardian.',
    color: '#7C3AED',
    bg: '#FAF5FF',
    border: '#E9D5FF',
    moduleIds: CUADRE_ENV_ALL_ITEMS.map((item) => item.id)
  }
];

