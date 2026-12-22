// Servicio Mock Autónomo para Analítica en Tiempo Real, Suscripciones, Roles y Módulos de Proyectos
// Ninguna de estas operaciones modifica la base de datos real.

export interface AnalyticsKPIs {
  monthlyActive: number;
  monthlyActiveChange: number;
  stickiness: number;
  stickinessChange: number;
  medianSession: string;
  medianSessionChange: string;
  newSignups: number;
  newSignupsChange: number;
  totalRevenue: number;
  totalRevenueChange: number;
  mrr: number;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  projectId: string;
  projectName: string;
  badgeColor: string;
  price: number;
  currency: string;
  billingCycle: 'mensual' | 'anual' | 'trimestral';
  userLimit: number;
  features: string[];
  activeSubscribers: number;
  status: 'active' | 'archived';
}

export interface RolePermission {
  id: string;
  name: string;
  description: string;
  category: string;
  moduleCode?: string;
  action?: string;
}

export interface CustomRole {
  id: string | number;
  name: string;
  description: string;
  color: string;
  companyId?: number;
  companyName?: string;
  userCount: number;
  modules?: string[];
  permissions: string[];
  isSystem?: boolean;
  isSystemRole?: boolean;
}

export interface ProjectFeatureModule {
  id: string;
  code: string;
  name: string;
  description: string;
  category: 'Fiscal & Facturación' | 'Caja & Arqueo' | 'Operaciones & Stock' | 'Operaciones & Servicios' | 'Comercial & CRM' | 'Seguridad & Auditoría';
  icon: string;
  monthlyPriceAddon: number;
  minVersion: string;
  activeProjects: string[]; // IDs de proyectos que tienen este módulo habilitado
}

const STORAGE_KEYS = {
  SUBSCRIPTIONS: 'cuadreenv_mock_subscriptions_v1',
  ROLES: 'cuadreenv_mock_roles_v1',
  MODULES: 'cuadreenv_mock_modules_v1'
};

const DEFAULT_SUBSCRIPTIONS: SubscriptionPlan[] = [
  {
    id: 'SUB-CUADRE-BASIC',
    name: 'Cuadre Básico',
    projectId: 'PRJ-CUADRE',
    projectName: 'CuadreEnv SaaS',
    badgeColor: '#4B3FDE',
    price: 29,
    currency: 'USD',
    billingCycle: 'mensual',
    userLimit: 3,
    features: ['1 Caja física', 'Arqueo ciego estándar', 'Cierres Z diarios', 'Exportación PDF'],
    activeSubscribers: 42,
    status: 'active'
  },
  {
    id: 'SUB-CUADRE-PRO',
    name: 'Cuadre Profesional Multi-Caja',
    projectId: 'PRJ-CUADRE',
    projectName: 'CuadreEnv SaaS',
    badgeColor: '#4B3FDE',
    price: 49,
    currency: 'USD',
    billingCycle: 'mensual',
    userLimit: 10,
    features: ['Hasta 5 Cajas', 'Auditoría anti-fraude', 'Alertas WhatsApp/Email', 'Multi-usuario en vivo', 'Soporte prioritario'],
    activeSubscribers: 88,
    status: 'active'
  },
  {
    id: 'SUB-FACTURA-DGII',
    name: 'Facturación Electrónica e-CF',
    projectId: 'PRJ-FACTURA',
    projectName: 'Facturación DGII',
    badgeColor: '#0EA5E9',
    price: 39,
    currency: 'USD',
    billingCycle: 'mensual',
    userLimit: 5,
    features: ['Emisión e-CF ilimitada', 'Reportes 606 y 607', 'Certificado digital integrado', 'Validación RNC DGII en vivo'],
    activeSubscribers: 64,
    status: 'active'
  },
  {
    id: 'SUB-POS-RETAIL',
    name: 'POS Punto de Venta Retail',
    projectId: 'PRJ-POS',
    projectName: 'NurbanSoft POS',
    badgeColor: '#10B981',
    price: 59,
    currency: 'USD',
    billingCycle: 'mensual',
    userLimit: 8,
    features: ['Terminal táctil de ventas', 'Comanderas térmicas', 'Descuentos y propinas', 'Control de turnos'],
    activeSubscribers: 51,
    status: 'active'
  },
  {
    id: 'SUB-ALMACEN-PRO',
    name: 'Gestión Integral de Almacenes',
    projectId: 'PRJ-ALMACEN',
    projectName: 'Almacén Central',
    badgeColor: '#F59E0B',
    price: 35,
    currency: 'USD',
    billingCycle: 'mensual',
    userLimit: 6,
    features: ['Kardex multialmacén', 'Transferencias intersucursales', 'Alertas de punto de reorden', 'Control de lotes'],
    activeSubscribers: 29,
    status: 'active'
  },
  {
    id: 'SUB-ENTERPRISE-SUITE',
    name: 'Suite Global Enterprise All-in-One',
    projectId: 'ALL',
    projectName: 'Todos los Proyectos',
    badgeColor: '#8B5CF6',
    price: 199,
    currency: 'USD',
    billingCycle: 'mensual',
    userLimit: 50,
    features: ['Acceso a los 5 proyectos del ecosistema', 'Usuarios ilimitados', 'API satélite dedicada', 'SLA 99.9% y soporte 24/7'],
    activeSubscribers: 16,
    status: 'active'
  },
  {
    id: 'SUB-DISTRIB-CORP',
    name: 'Distribución en Ruta & B2B Corporativo',
    projectId: 'PRJ-CUADRE',
    projectName: 'CuadreEnv SaaS',
    badgeColor: '#0891B2',
    price: 89,
    currency: 'USD',
    billingCycle: 'mensual',
    userLimit: 15,
    features: [
      'Rutas de camiones y hojas de despacho',
      'Liquidación automática a caja de surtidores',
      'Cartera corporativa B2B y crédito a 15/30/60 días',
      'Emisión de facturas NCF B01 (Crédito Fiscal)',
      'Venta fraccionada por pesos o medidas en POS'
    ],
    activeSubscribers: 28,
    status: 'active'
  }
];

export const PERMISSIONS_CATALOG: RolePermission[] = [
  // dashboard
  { id: 'dashboard:view', name: 'Ver Dashboard', description: 'Visualizar inicio e indicadores ejecutivos', category: 'Dashboard / Inicio', moduleCode: 'dashboard', action: 'view' },

  // sales
  { id: 'sales:view', name: 'Ver Ventas & POS', description: 'Consultar ventas, pedidos y servicios', category: 'Ventas & POS', moduleCode: 'sales', action: 'view' },
  { id: 'sales:create', name: 'Crear Ventas', description: 'Registrar ventas rápidas y cotizaciones', category: 'Ventas & POS', moduleCode: 'sales', action: 'create' },
  { id: 'sales:edit', name: 'Editar Ventas', description: 'Modificar borradores y partidas de venta', category: 'Ventas & POS', moduleCode: 'sales', action: 'edit' },
  { id: 'sales:delete', name: 'Anular Ventas', description: 'Cancelar y anular operaciones de venta', category: 'Ventas & POS', moduleCode: 'sales', action: 'delete' },
  { id: 'sales:export', name: 'Exportar Ventas', description: 'Descargar reportes y cierres comerciales', category: 'Ventas & POS', moduleCode: 'sales', action: 'export' },

  // sales.corporate (Ventas Corporativas B2B)
  { id: 'corporate.read', name: 'Consultar Cartera B2B', description: 'Consultar cartera corporativa y estados de cuenta', category: 'Ventas Corporativas & B2B', moduleCode: 'sales.corporate', action: 'view' },
  { id: 'corporate.write', name: 'Crear Órdenes & Crédito', description: 'Crear órdenes comerciales y asignar límites de crédito', category: 'Ventas Corporativas & B2B', moduleCode: 'sales.corporate', action: 'create' },
  { id: 'corporate.approve_credit', name: 'Aprobar Exceso de Crédito', description: 'Autorizar despacho cuando excede el límite de crédito', category: 'Ventas Corporativas & B2B', moduleCode: 'sales.corporate', action: 'approve' },

  // sales.distribution (Rutas de Distribución & Surtidores)
  { id: 'distribution.manifest', name: 'Cargar Manifiesto Camión', description: 'Crear y cargar hojas de despacho a camiones', category: 'Rutas & Distribución', moduleCode: 'sales.distribution', action: 'create' },
  { id: 'distribution.sell', name: 'Venta en Ruta', description: 'Registrar ventas en calle desde el vehículo', category: 'Rutas & Distribución', moduleCode: 'sales.distribution', action: 'create' },
  { id: 'distribution.liquidate', name: 'Liquidar Surtidor', description: 'Liquidar chofer/surtidor y cuadrar efectivo con caja', category: 'Rutas & Distribución', moduleCode: 'sales.distribution', action: 'edit' },

  // products.detail_sales (Venta al Detalle / Fraccionada)
  { id: 'products.detail_sales', name: 'Venta Fraccionada en POS', description: 'Despacho por valor en dinero o fracción de medida', category: 'Venta al Detalle', moduleCode: 'products.detail_sales', action: 'view' },
  { id: 'detail_sales.fractional', name: 'Despacho de Menudeo', description: 'Habilitar pesaje fraccionado desde sacos y empaques grandes', category: 'Venta al Detalle', moduleCode: 'products.detail_sales', action: 'create' },

  // cashregister
  { id: 'cashregister:view', name: 'Ver Caja Registradora', description: 'Consultar estado de turno y balances', category: 'Caja Registradora & Turnos', moduleCode: 'cashregister', action: 'view' },
  { id: 'cashregister:create', name: 'Abrir Turno de Caja', description: 'Iniciar turnos y registrar fondo base', category: 'Caja Registradora & Turnos', moduleCode: 'cashregister', action: 'create' },
  { id: 'cashregister:edit', name: 'Ajustes de Turno', description: 'Registrar gastos y diferencias de efectivo', category: 'Caja Registradora & Turnos', moduleCode: 'cashregister', action: 'edit' },
  { id: 'cashregister:approve', name: 'Aprobar Cierre Z', description: 'Autorizar arqueo ciego y cierre Z fiscal', category: 'Caja Registradora & Turnos', moduleCode: 'cashregister', action: 'approve' },

  // billing
  { id: 'billing:view', name: 'Ver Facturación & NCF', description: 'Consultar facturas electrónicas e-CF y NCF', category: 'Facturación & NCF', moduleCode: 'billing', action: 'view' },
  { id: 'billing:create', name: 'Emitir Facturas Fiscales', description: 'Timbrar comprobantes e-CF y notas de crédito', category: 'Facturación & NCF', moduleCode: 'billing', action: 'create' },
  { id: 'billing:edit', name: 'Editar Comprobantes', description: 'Modificar borradores de facturación', category: 'Facturación & NCF', moduleCode: 'billing', action: 'edit' },
  { id: 'billing:delete', name: 'Anular Facturas Fiscales', description: 'Cancelar NCF con notas de crédito', category: 'Facturación & NCF', moduleCode: 'billing', action: 'delete' },
  { id: 'billing:export', name: 'Exportar Reportes 606/607', description: 'Generar archivos TXT y resúmenes de impuestos', category: 'Facturación & NCF', moduleCode: 'billing', action: 'export' },

  // receivables
  { id: 'receivables:view', name: 'Ver Cuentas por Cobrar', description: 'Consultar vencimientos y cartera pendiente', category: 'Cuentas por Cobrar', moduleCode: 'receivables', action: 'view' },
  { id: 'receivables:create', name: 'Registrar Cobros', description: 'Aplicar abonos y recibos de caja a facturas', category: 'Cuentas por Cobrar', moduleCode: 'receivables', action: 'create' },
  { id: 'receivables:edit', name: 'Ajustar Créditos', description: 'Modificar plazos y condiciones de cobro', category: 'Cuentas por Cobrar', moduleCode: 'receivables', action: 'edit' },
  { id: 'receivables:delete', name: 'Anular Cobros', description: 'Reversar recibos de cobranza', category: 'Cuentas por Cobrar', moduleCode: 'receivables', action: 'delete' },
  { id: 'receivables:export', name: 'Exportar Antigüedad', description: 'Descargar balance de antigüedad de saldos', category: 'Cuentas por Cobrar', moduleCode: 'receivables', action: 'export' },

  // customers
  { id: 'customers:view', name: 'Ver Clientes & CRM', description: 'Consultar directorio y fichas comerciales', category: 'Clientes & CRM', moduleCode: 'customers', action: 'view' },
  { id: 'customers:create', name: 'Crear Clientes', description: 'Registrar nuevos clientes con RNC o Cédula', category: 'Clientes & CRM', moduleCode: 'customers', action: 'create' },
  { id: 'customers:edit', name: 'Editar Clientes', description: 'Modificar datos de contacto y límites crediticios', category: 'Clientes & CRM', moduleCode: 'customers', action: 'edit' },
  { id: 'customers:delete', name: 'Archivar Clientes', description: 'Desactivar clientes de la base comercial', category: 'Clientes & CRM', moduleCode: 'customers', action: 'delete' },
  { id: 'customers:export', name: 'Exportar Clientes', description: 'Descargar cartera en Excel y CSV', category: 'Clientes & CRM', moduleCode: 'customers', action: 'export' },

  // inventory
  { id: 'inventory:view', name: 'Ver Inventario & Stock', description: 'Consultar almacenes, existencias y productos', category: 'Inventario & Stock', moduleCode: 'inventory', action: 'view' },
  { id: 'inventory:create', name: 'Registrar Entradas / Productos', description: 'Crear productos y entradas de almacén', category: 'Inventario & Stock', moduleCode: 'inventory', action: 'create' },
  { id: 'inventory:edit', name: 'Ajustar Existencias', description: 'Modificar stock, costos y transferencias', category: 'Inventario & Stock', moduleCode: 'inventory', action: 'edit' },
  { id: 'inventory:delete', name: 'Baja de Mercancía', description: 'Dar de baja productos averiados o mermas', category: 'Inventario & Stock', moduleCode: 'inventory', action: 'delete' },
  { id: 'inventory:export', name: 'Exportar Kardex', description: 'Descargar valuación de inventario y movimientos', category: 'Inventario & Stock', moduleCode: 'inventory', action: 'export' },

  // purchases
  { id: 'purchases:view', name: 'Ver Compras & Proveedores', description: 'Consultar órdenes de compra y pagos', category: 'Compras & Proveedores', moduleCode: 'purchases', action: 'view' },
  { id: 'purchases:create', name: 'Crear Órdenes de Compra', description: 'Emitir pedidos y recepciones de mercancía', category: 'Compras & Proveedores', moduleCode: 'purchases', action: 'create' },
  { id: 'purchases:edit', name: 'Modificar Compras', description: 'Ajustar costos y órdenes pendientes', category: 'Compras & Proveedores', moduleCode: 'purchases', action: 'edit' },
  { id: 'purchases:delete', name: 'Cancelar Órdenes', description: 'Anular compras y devoluciones a proveedor', category: 'Compras & Proveedores', moduleCode: 'purchases', action: 'delete' },
  { id: 'purchases:export', name: 'Exportar Compras', description: 'Descargar historial de adquisiciones', category: 'Compras & Proveedores', moduleCode: 'purchases', action: 'export' },

  // reports
  { id: 'reports:view', name: 'Ver Métricas & Reportes', description: 'Consultar gráficos analíticos y reportes DGII', category: 'Métricas & Reportes DGII', moduleCode: 'reports', action: 'view' },
  { id: 'reports:export', name: 'Exportar Reportes Fiscales', description: 'Descargar libros contables y reportes oficiales', category: 'Métricas & Reportes DGII', moduleCode: 'reports', action: 'export' },

  // audit
  { id: 'audit:view', name: 'Ver Auditoría & Antirrobo', description: 'Consultar bitácora inmutable y Fraud Guardian', category: 'Auditoría & Antirrobo', moduleCode: 'audit', action: 'view' },
  { id: 'audit:approve', name: 'Bandeja de Aprobaciones', description: 'Aprobar excepciones y auditorías especiales', category: 'Auditoría & Antirrobo', moduleCode: 'audit', action: 'approve' },
  { id: 'audit:export', name: 'Exportar Bitácora Forense', description: 'Descargar historial con hashes SHA-256', category: 'Auditoría & Antirrobo', moduleCode: 'audit', action: 'export' },

  // company
  { id: 'company:view', name: 'Ver Administración de Empresa', description: 'Consultar datos de empresa, sucursales y usuarios', category: 'Administración & Empresa', moduleCode: 'company', action: 'view' },
  { id: 'company:create', name: 'Crear Usuarios & Roles', description: 'Registrar nuevos colaboradores y roles por módulo', category: 'Administración & Empresa', moduleCode: 'company', action: 'create' },
  { id: 'company:edit', name: 'Modificar Parámetros', description: 'Configurar permisos de empresa e impuestos', category: 'Administración & Empresa', moduleCode: 'company', action: 'edit' },
  { id: 'company:delete', name: 'Eliminar Usuarios & Roles', description: 'Revocar accesos y dar de baja roles', category: 'Administración & Empresa', moduleCode: 'company', action: 'delete' }
];

const ALL_CANONICAL_PERMS = PERMISSIONS_CATALOG.map(p => p.id);

export const DEFAULT_ROLES: CustomRole[] = [
  {
    id: 'ROLE-ADMIN',
    name: 'SuperAdmin General',
    description: 'Acceso irrestricto a todos los módulos y tenants del SaaS CuadreEnv',
    color: '#4B3FDE',
    companyId: 0,
    companyName: 'Global / Sistema',
    userCount: 4,
    modules: ['dashboard', 'sales', 'sales.corporate', 'sales.distribution', 'products.detail_sales', 'cashregister', 'billing', 'receivables', 'customers', 'inventory', 'purchases', 'reports', 'audit', 'company'],
    permissions: ALL_CANONICAL_PERMS,
    isSystem: true,
    isSystemRole: true
  },
  {
    id: 'ROLE-TENANT-ADMIN',
    name: 'Admin de Empresa (Tenant Owner)',
    description: 'Administrador de empresa con acceso completo a todos los módulos contratados',
    color: '#4B3FDE',
    companyId: 0,
    companyName: 'Global / Sistema',
    userCount: 8,
    modules: ['dashboard', 'sales', 'sales.corporate', 'sales.distribution', 'products.detail_sales', 'cashregister', 'billing', 'receivables', 'customers', 'inventory', 'purchases', 'reports', 'audit', 'company'],
    permissions: ALL_CANONICAL_PERMS,
    isSystem: true,
    isSystemRole: true
  },
  {
    id: 'ROLE-SUPERVISOR',
    name: 'Supervisor de Operaciones',
    description: 'Supervisión de ventas, caja, arqueos, inventario y auditoría antifraude',
    color: '#10B981',
    companyId: 0,
    companyName: 'Global / Sistema',
    userCount: 14,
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
    isSystem: true,
    isSystemRole: true
  },
  {
    id: 'ROLE-CAJERO-NOCHE',
    name: 'Cajero Turno Noche',
    description: 'Rol personalizado para cajeros nocturnos con acceso a ventas, turnos de caja y clientes',
    color: '#EC4899',
    companyId: 1,
    companyName: 'CuadreEnv, SRL (Tenant #1)',
    userCount: 3,
    modules: ['sales', 'cashregister', 'customers'],
    permissions: [
      'sales:view', 'sales:create',
      'cashregister:view', 'cashregister:create',
      'customers:view'
    ],
    isSystem: false,
    isSystemRole: false
  },
  {
    id: 'ROLE-ALMACEN-DESPACHO',
    name: 'Despachador Almacén',
    description: 'Personal de almacén encargado de entradas, transferencias y órdenes de compra',
    color: '#8B5CF6',
    companyId: 1,
    companyName: 'CuadreEnv, SRL (Tenant #1)',
    userCount: 2,
    modules: ['inventory', 'purchases'],
    permissions: [
      'inventory:view', 'inventory:create', 'inventory:edit',
      'purchases:view', 'purchases:create'
    ],
    isSystem: false,
    isSystemRole: false
  },
  {
    id: 'ROLE-AUDITOR-EXTERNO',
    name: 'Auditor Externo',
    description: 'Revisión y exportación de reportes fiscales DGII y bitácora antifraude',
    color: '#64748B',
    companyId: 1,
    companyName: 'CuadreEnv, SRL (Tenant #1)',
    userCount: 1,
    modules: ['reports', 'audit'],
    permissions: [
      'reports:view', 'reports:export',
      'audit:view', 'audit:export'
    ],
    isSystem: false,
    isSystemRole: false
  },
  {
    id: 'ROLE-CAJERO',
    name: 'Cajero',
    description: 'Operación diaria de mostrador, facturación y arqueo de turnos',
    color: '#F59E0B',
    companyId: 0,
    companyName: 'Global / Sistema',
    userCount: 38,
    modules: ['dashboard', 'sales', 'cashregister', 'customers', 'products.detail_sales'],
    permissions: [
      'dashboard:view', 'sales:view', 'sales:create', 'cashregister:view', 'cashregister:create', 'customers:view',
      'products.detail_sales', 'detail_sales.fractional'
    ],
    isSystem: true,
    isSystemRole: true
  },
  {
    id: 'ROLE-SURTIDOR',
    name: 'Surtidor / Chofer de Reparto',
    description: 'Acceso exclusivo a la interfaz de su ruta asignada para registrar ventas y liquidar el camión en base',
    color: '#D97706',
    companyId: 0,
    companyName: 'Global / Sistema',
    userCount: 16,
    modules: ['sales.distribution'],
    permissions: [
      'distribution.manifest',
      'distribution.sell',
      'distribution.liquidate'
    ],
    isSystem: true,
    isSystemRole: true
  },
  {
    id: 'ROLE-VENDEDOR',
    name: 'Vendedor',
    description: 'Atención comercial, cotizaciones, catálogo de productos y clientes',
    color: '#0EA5E9',
    companyId: 0,
    companyName: 'Global / Sistema',
    userCount: 22,
    modules: ['dashboard', 'sales', 'inventory', 'customers'],
    permissions: ['dashboard:view', 'sales:view', 'sales:create', 'inventory:view', 'customers:view', 'customers:create'],
    isSystem: true,
    isSystemRole: true
  }
];

const DEFAULT_MODULES: ProjectFeatureModule[] = [
  {
    id: 'MOD-ECF',
    code: 'FE_ECF_DGII',
    name: 'Facturación Electrónica e-CF DGII',
    description: 'Firma XML digital con certificado X.509, envío a DGII y generación de código QR fiscal',
    category: 'Fiscal & Facturación',
    icon: 'file-invoice',
    monthlyPriceAddon: 25,
    minVersion: 'v2.4.0',
    activeProjects: ['PRJ-CUADRE', 'PRJ-FACTURA', 'PRJ-POS']
  },
  {
    id: 'MOD-AGENDA',
    code: 'APPOINTMENTS_AGENDA',
    name: 'Agenda Inteligente & Citas Online',
    description: 'Calendario multi-especialista, portal público de autoservicio con enlace personalizado, recordatorios y cobro integrado',
    category: 'Operaciones & Servicios',
    icon: 'calendar',
    monthlyPriceAddon: 20,
    minVersion: 'v2.5.0',
    activeProjects: ['PRJ-CUADRE', 'PRJ-POS']
  },
  {
    id: 'MOD-ARQUEO-CIEGO',
    code: 'CAJA_ARQUEO_CIEGO',
    name: 'Arqueo Ciego & Anti-Fraude',
    description: 'Conteo físico sin mostrar monto esperado de sistema para eliminar fraudes en turno',
    category: 'Caja & Arqueo',
    icon: 'lock',
    monthlyPriceAddon: 15,
    minVersion: 'v1.8.0',
    activeProjects: ['PRJ-CUADRE', 'PRJ-POS']
  },
  {
    id: 'MOD-COMANDAS',
    code: 'POS_KITCHEN_COMANDAS',
    name: 'Monitor de Comandas en Vivo',
    description: 'Despacho de pedidos a cocina y estaciones con alertas sonoras en tiempo real',
    category: 'Operaciones & Stock',
    icon: 'utensils',
    monthlyPriceAddon: 20,
    minVersion: 'v2.0.1',
    activeProjects: ['PRJ-POS']
  },
  {
    id: 'MOD-KARDEX',
    code: 'STOCK_KARDEX_LOTES',
    name: 'Kardex PEPS / UEPS & Lotes',
    description: 'Trazabilidad de vencimientos, números de serie y costo promedio ponderado',
    category: 'Operaciones & Stock',
    icon: 'boxes-stacked',
    monthlyPriceAddon: 20,
    minVersion: 'v2.1.0',
    activeProjects: ['PRJ-ALMACEN', 'PRJ-POS']
  },
  {
    id: 'MOD-CRM-PIPELINE',
    code: 'CRM_SALES_PIPELINE',
    name: 'Embudo de Ventas Kanban & Leads',
    description: 'Seguimiento de prospectos, cotizaciones automáticas y recordatorios de cierre',
    category: 'Comercial & CRM',
    icon: 'kanban',
    monthlyPriceAddon: 18,
    minVersion: 'v1.5.0',
    activeProjects: ['PRJ-CRM']
  },
  {
    id: 'MOD-NOTIF-WS',
    code: 'NOTIF_WHATSAPP_GMAIL',
    name: 'Notificaciones WhatsApp & Gmail',
    description: 'Envío automático de recibos, estados de cuenta y recordatorios de pago de licencia',
    category: 'Comercial & CRM',
    icon: 'message-circle',
    monthlyPriceAddon: 12,
    minVersion: 'v1.2.0',
    activeProjects: ['PRJ-CUADRE', 'PRJ-FACTURA', 'PRJ-POS', 'PRJ-ALMACEN', 'PRJ-CRM']
  },
  {
    id: 'MOD-AUDIT-FORENSIC',
    code: 'SECURITY_AUDIT_LOGS',
    name: 'Auditoría Forense y Monitoreo IP',
    description: 'Captura inmutable de cada acción administrativa con geolocalización y severidad',
    category: 'Seguridad & Auditoría',
    icon: 'shield',
    monthlyPriceAddon: 30,
    minVersion: 'v3.0.0',
    activeProjects: ['PRJ-CUADRE', 'PRJ-FACTURA', 'PRJ-POS', 'PRJ-ALMACEN', 'PRJ-CRM']
  },
  {
    id: 'MOD-MULTI-SUCURSAL',
    code: 'CORP_MULTI_BRANCH',
    name: 'Consolidación Multi-Sucursal',
    description: 'Cierres consolidados de múltiples empresas y sucursales bajo una sola cuenta',
    category: 'Operaciones & Stock',
    icon: 'building',
    monthlyPriceAddon: 35,
    minVersion: 'v2.5.0',
    activeProjects: ['PRJ-CUADRE', 'PRJ-ALMACEN']
  }
];

export const mockAnalyticsService = {
  getKPIs(): AnalyticsKPIs {
    return {
      monthlyActive: 6437,
      monthlyActiveChange: 3.2,
      stickiness: 39.1,
      stickinessChange: 1.4,
      medianSession: '14m 32s',
      medianSessionChange: '-48s',
      newSignups: 572,
      newSignupsChange: 12.5,
      totalRevenue: 42850,
      totalRevenueChange: 8.4,
      mrr: 18450
    };
  },

  getActiveUsersSeries() {
    return {
      months: ['Sep', 'Oct', 'Nov', 'Dic', 'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul'],
      daily: [1450, 1500, 1520, 1550, 1600, 1720, 1850, 1950, 2100, 2250, 2380],
      weekly: [2800, 2950, 3050, 3100, 3400, 3650, 3900, 4100, 4300, 4450, 4620],
      monthly: [3400, 3650, 3800, 3950, 4350, 4600, 4900, 5200, 5450, 5800, 6437]
    };
  },

  getAcquisitionSources() {
    return {
      totalSignups: 8942,
      sources: [
        { label: 'Organic', count: 3218, percentage: 36, color: '#8B5CF6' },
        { label: 'SSO / SCIM', count: 2104, percentage: 23.5, color: '#EC4899' },
        { label: 'Referral', count: 1940, percentage: 21.7, color: '#0EA5E9' },
        { label: 'Invite link', count: 1200, percentage: 13.4, color: '#F59E0B' },
        { label: 'Paid', count: 480, percentage: 5.4, color: '#10B981' }
      ]
    };
  },

  getRetentionCurve() {
    return [
      { week: 'Week 1', rate: 100 },
      { week: 'Week 2', rate: 74 },
      { week: 'Week 3', rate: 62 },
      { week: 'Week 4', rate: 55 },
      { week: 'Week 8', rate: 47 },
      { week: 'Week 12', rate: 42 },
      { week: 'Week 24', rate: 39 }
    ];
  },

  getUsersByRegion() {
    return [
      { region: 'North America', count: 3800, percentage: 59 },
      { region: 'Europe', count: 3100, percentage: 48 },
      { region: 'Asia Pacific', count: 2200, percentage: 34 },
      { region: 'Latin America', count: 1400, percentage: 22 },
      { region: 'Middle East', count: 980, percentage: 15 },
      { region: 'Africa', count: 420, percentage: 7 }
    ];
  },

  getFeatureAdoption() {
    return [
      { feature: 'Reports & exports', percentage: 84, color: '#8B5CF6' },
      { feature: 'Team collaboration', percentage: 71, color: '#0EA5E9' },
      { feature: 'API & integrations', percentage: 46, color: '#EC4899' },
      { feature: 'Multi-tenant billing', percentage: 38, color: '#10B981' }
    ];
  },

  getCohortSnapshots() {
    return [
      { cohort: 'May 2026', signups: 849, retention: 46 },
      { cohort: 'April 2026', signups: 611, retention: 44 },
      { cohort: 'March 2026', signups: 720, retention: 49 },
      { cohort: 'February 2026', signups: 580, retention: 43 }
    ];
  },

  // Heatmap: 5 días (Mon-Fri) x 12 ventanas horarias (00:00 a 22:00 en saltos de 2h)
  getSignInHeatmap() {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    const hours = ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];
    
    // Intensidad del 1 al 5 (1: muy suave, 5: pico de concurrencia)
    const matrix: number[][] = [
      [1, 1, 1, 3, 4, 5, 4, 3, 5, 4, 2, 2], // Mon
      [1, 1, 1, 3, 5, 5, 4, 3, 5, 4, 3, 2], // Tue
      [1, 1, 1, 3, 4, 5, 4, 4, 5, 4, 2, 1], // Wed
      [1, 1, 1, 3, 5, 5, 5, 4, 5, 4, 3, 2], // Thu
      [1, 1, 1, 2, 4, 4, 3, 3, 4, 3, 2, 1]  // Fri
    ];

    return { days, hours, matrix };
  },

  // Ubicación geográfica de usuarios con coordenadas relativas porcentuales (X, Y) y tamaño
  getGeographicMarkers() {
    return [
      { name: 'North America (East)', x: 26, y: 32, size: 28, count: 2450 },
      { name: 'North America (West)', x: 18, y: 30, size: 20, count: 1350 },
      { name: 'Western Europe', x: 51, y: 25, size: 26, count: 2100 },
      { name: 'Latin America (Caribbean & Central)', x: 28, y: 48, size: 16, count: 820 },
      { name: 'South America (Brazil / South)', x: 35, y: 72, size: 18, count: 580 },
      { name: 'Middle East', x: 62, y: 39, size: 15, count: 980 },
      { name: 'Southeast Asia', x: 80, y: 55, size: 22, count: 1650 },
      { name: 'West Africa', x: 48, y: 52, size: 14, count: 420 }
    ];
  },

  // ---------------- SUBSCRIPCIONES (MOCK) ----------------
  getSubscriptions(): SubscriptionPlan[] {
    const raw = localStorage.getItem(STORAGE_KEYS.SUBSCRIPTIONS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(DEFAULT_SUBSCRIPTIONS));
      return DEFAULT_SUBSCRIPTIONS;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return DEFAULT_SUBSCRIPTIONS;
    }
  },

  createSubscription(plan: Omit<SubscriptionPlan, 'id' | 'activeSubscribers'>): SubscriptionPlan {
    const list = this.getSubscriptions();
    const newId = `SUB-${String(plan.name).slice(0, 5).toUpperCase().replace(/[^A-Z]/g, '')}-${Date.now().toString().slice(-4)}`;
    const created: SubscriptionPlan = {
      ...plan,
      id: newId,
      activeSubscribers: 0
    };
    list.unshift(created);
    localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(list));
    return created;
  },

  updateSubscription(id: string, plan: Partial<SubscriptionPlan>): SubscriptionPlan | null {
    const list = this.getSubscriptions();
    const index = list.findIndex(p => p.id === id);
    if (index === -1) return null;
    list[index] = { ...list[index], ...plan };
    localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(list));
    return list[index];
  },

  deleteSubscription(id: string): boolean {
    const list = this.getSubscriptions();
    const filtered = list.filter(p => p.id !== id);
    localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(filtered));
    return true;
  },

  // ---------------- ROLES & PERMISOS (MOCK) ----------------
  getRoles(): CustomRole[] {
    const raw = localStorage.getItem(STORAGE_KEYS.ROLES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.ROLES, JSON.stringify(DEFAULT_ROLES));
      return DEFAULT_ROLES;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return DEFAULT_ROLES;
    }
  },

  createRole(roleData: Omit<CustomRole, 'id' | 'userCount'>): CustomRole {
    const list = this.getRoles();
    const newId = `ROLE-${Date.now().toString().slice(-4)}`;
    const created: CustomRole = {
      ...roleData,
      id: newId,
      userCount: 0
    };
    list.push(created);
    localStorage.setItem(STORAGE_KEYS.ROLES, JSON.stringify(list));
    return created;
  },

  updateRole(id: string | number, roleData: Partial<CustomRole>): CustomRole | null {
    const list = this.getRoles();
    const index = list.findIndex(r => String(r.id) === String(id));
    if (index === -1) return null;
    list[index] = { ...list[index], ...roleData };
    localStorage.setItem(STORAGE_KEYS.ROLES, JSON.stringify(list));
    return list[index];
  },

  deleteRole(id: string | number): boolean {
    const list = this.getRoles();
    const filtered = list.filter(r => String(r.id) !== String(id));
    localStorage.setItem(STORAGE_KEYS.ROLES, JSON.stringify(filtered));
    return true;
  },

  // ---------------- GESTIÓN DE MÓDULOS DE PROYECTOS (MOCK) ----------------
  getProjectModules(): ProjectFeatureModule[] {
    const raw = localStorage.getItem(STORAGE_KEYS.MODULES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.MODULES, JSON.stringify(DEFAULT_MODULES));
      return DEFAULT_MODULES;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return DEFAULT_MODULES;
    }
  },

  createProjectModule(modData: Omit<ProjectFeatureModule, 'id'>): ProjectFeatureModule {
    const list = this.getProjectModules();
    const newId = `MOD-${Date.now().toString().slice(-4)}`;
    const created: ProjectFeatureModule = {
      ...modData,
      id: newId
    };
    list.unshift(created);
    localStorage.setItem(STORAGE_KEYS.MODULES, JSON.stringify(list));
    return created;
  },

  toggleModuleForProject(moduleId: string, projectId: string): boolean {
    const list = this.getProjectModules();
    const mod = list.find(m => m.id === moduleId);
    if (!mod) return false;

    if (mod.activeProjects.includes(projectId)) {
      mod.activeProjects = mod.activeProjects.filter(p => p !== projectId);
    } else {
      mod.activeProjects.push(projectId);
    }

    localStorage.setItem(STORAGE_KEYS.MODULES, JSON.stringify(list));
    return true;
  },

  deleteModule(id: string): boolean {
    const list = this.getProjectModules();
    const filtered = list.filter(m => m.id !== id);
    localStorage.setItem(STORAGE_KEYS.MODULES, JSON.stringify(filtered));
    return true;
  }
};
