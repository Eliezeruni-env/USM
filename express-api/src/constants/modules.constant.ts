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

export interface SaasModule {
  code: string;
  name: string;
  category: 'Comercial' | 'Operaciones' | 'Finanzas' | 'Control' | 'Administracion';
  description: string;
  actions: ('view' | 'create' | 'edit' | 'delete' | 'approve' | 'export')[];
  routes?: string[];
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

export const SAAS_MODULES: SaasModule[] = [
  {
    code: 'dashboard',
    name: 'Dashboard / Inicio',
    category: 'Comercial',
    description: 'Resumen general, métricas en vivo y accesos directos del negocio.',
    actions: ['view'],
    routes: ['/dashboard']
  },
  {
    code: 'sales',
    name: 'Ventas & POS',
    category: 'Comercial',
    description: 'Punto de Venta (POS), facturación rápida, ventas móviles, cotizaciones y servicios.',
    actions: ['view', 'create', 'edit', 'delete', 'export'],
    routes: ['/sales', '/sales/quick-sale', '/mobile', '/services']
  },
  {
    code: 'sales.corporate',
    name: 'Ventas Corporativas & Líneas de Crédito',
    category: 'Comercial',
    description: 'Gestión de clientes empresa con RNC fiscal, límites de crédito, plazos a 15/30/60 días y emisión de facturas con NCF B01 (Crédito Fiscal).',
    actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'],
    routes: ['/sales/corporate', '/sales/corporate-orders']
  },
  {
    code: 'sales.distribution',
    name: 'Rutas de Distribución y Venta al Paso',
    category: 'Comercial',
    description: 'Despacho de camiones de reparto, hojas de carga desde almacén central, ventas itinerantes a colmados y liquidación automática de efectivo/mercancía devuelta a caja.',
    actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'],
    routes: ['/sales/distribution', '/sales/routes']
  },
  {
    code: 'products.detail_sales',
    name: 'Venta Fraccionada y Menudeo en POS',
    category: 'Operaciones',
    description: 'Habilita el despacho por pesos en dinero (RD$ 10, RD$ 25, RD$ 50) o por fracciones de medida (libras, kilos) desde sacos y empaques grandes.',
    actions: ['view', 'create', 'edit'],
    routes: ['/pos', '/sales/quick-sale', '/products/detail-sales']
  },
  {
    code: 'cashregister',
    name: 'Caja Registradora',
    category: 'Comercial',
    description: 'Apertura de turnos, fondo inicial, entradas/salidas de efectivo (CashIn/Out), arqueo ciego y cierre de caja.',
    actions: ['view', 'create', 'edit', 'approve'],
    routes: ['/cash-register']
  },
  {
    code: 'billing',
    name: 'Facturación & NCF',
    category: 'Finanzas',
    description: 'Comprobantes fiscales con NCF (B01, B02, B14, B15), notas de crédito y anulación fiscal.',
    actions: ['view', 'create', 'edit', 'delete', 'export'],
    routes: ['/billing', '/credit-notes']
  },
  {
    code: 'receivables',
    name: 'Cuentas por Cobrar',
    category: 'Finanzas',
    description: 'Gestión de créditos a clientes, cobranzas, amortizaciones de saldo y estados de cuenta.',
    actions: ['view', 'create', 'edit', 'export'],
    routes: ['/receivables']
  },
  {
    code: 'customers',
    name: 'Clientes & CRM',
    category: 'Comercial',
    description: 'Directorio de clientes, validación de RNC/Cédula, límites de crédito y días de gracia.',
    actions: ['view', 'create', 'edit', 'delete', 'export'],
    routes: ['/customers']
  },
  {
    code: 'inventory',
    name: 'Inventario & Stock',
    category: 'Operaciones',
    description: 'Catálogo de productos, existencias multialmacén, entradas, salidas (mermas), transferencias entre depósitos y categorías.',
    actions: ['view', 'create', 'edit', 'delete', 'export'],
    routes: ['/inventory/stock', '/inventory/entries', '/inventory/outlets', '/inventory/transfers', '/inventory/warehouses', '/products', '/products/settings']
  },
  {
    code: 'inventory-entries',
    name: 'Entradas de Almacén (Manuales)',
    category: 'Operaciones',
    description: 'Registro e ingreso manual directo de existencias a almacén sin orden de compra previa.',
    actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'],
    routes: ['/inventory/entries', '/inventory/entries/create']
  },
  {
    code: 'purchases',
    name: 'Compras & Proveedores',
    category: 'Operaciones',
    description: 'Directorio de suplidores, órdenes de compra, recepciones de mercancía y pagos a proveedores.',
    actions: ['view', 'create', 'edit', 'delete', 'export'],
    routes: ['/purchases', '/purchases/suppliers', '/purchases/receipts', '/payments']
  },
  {
    code: 'purchases-receipts',
    name: 'Recepciones de Mercancía (Órdenes de Compra)',
    category: 'Operaciones',
    description: 'Recepción y verificación física de mercancía contra órdenes de compra formales de suplidores.',
    actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'],
    routes: ['/purchases/receipts', '/purchases/receipts/create']
  },
  {
    code: 'reports',
    name: 'Reportes & DGII',
    category: 'Control',
    description: 'Métricas de ventas, rentabilidad financiera y reportes tributarios DGII (Formatos 606 y 607).',
    actions: ['view', 'export'],
    routes: ['/metrics', '/billing/reports']
  },
  {
    code: 'audit',
    name: 'Auditoría & Seguridad',
    category: 'Control',
    description: 'Auditoría en vivo (gaveta abierta sin venta, retiros grandes), solicitudes de autorización y bandeja de vistos buenos.',
    actions: ['view', 'approve', 'export'],
    routes: ['/cash-register/fraud-guardian', '/inventory/manage-requests', '/admin/approvals']
  },
  {
    code: 'users',
    name: 'Usuarios & Equipo',
    category: 'Administracion',
    description: 'Gestión y administración de cuentas de empleados asignados al tenant.',
    actions: ['view', 'create', 'edit', 'delete'],
    routes: ['/users']
  },
  {
    code: 'admin-roles',
    name: 'Roles & Permisos',
    category: 'Administracion',
    description: 'Configuración y parametrización de roles y matriz de permisos por perfil.',
    actions: ['view', 'create', 'edit', 'delete'],
    routes: ['/admin/roles', '/admin/roles/matrix']
  },
  {
    code: 'admin-roles-matrix',
    name: 'Matriz de Permisos RBAC',
    category: 'Administracion',
    description: 'Matriz de permisos granulares por acción y módulo.',
    actions: ['view', 'edit'],
    routes: ['/admin/roles/matrix']
  },
  {
    code: 'admin-approvals',
    name: 'Bandeja de Aprobaciones',
    category: 'Administracion',
    description: 'Bandeja centralizada de autorizaciones pendientes de supervisión.',
    actions: ['view', 'approve'],
    routes: ['/admin/approvals']
  },
  {
    code: 'company-settings',
    name: 'Configuración de Empresa',
    category: 'Administracion',
    description: 'Parámetros fiscales, RNC, nombre comercial, comprobantes y preferencias.',
    actions: ['view', 'edit'],
    routes: ['/company/settings']
  },
  {
    code: 'profile',
    name: 'Mi Perfil de Usuario',
    category: 'Administracion',
    description: 'Perfil personal, credenciales y preferencias de cuenta.',
    actions: ['view', 'edit'],
    routes: ['/profile']
  },
  {
    code: 'company',
    name: 'Empresa & Administración (Global)',
    category: 'Administracion',
    description: 'Acceso general administrativo para usuarios con rol propietario o legacy.',
    actions: ['view', 'create', 'edit', 'delete'],
    routes: ['/users', '/admin/roles', '/admin/roles/matrix', '/company/settings']
  }
];
