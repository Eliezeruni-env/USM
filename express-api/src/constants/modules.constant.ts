// ============================================================================
// modules.constant.ts - Catálogo Oficial de Módulos del SaaS CuadreEnv
// ============================================================================

export interface SaasModule {
  code: string;
  name: string;
  category: 'Comercial' | 'Operaciones' | 'Finanzas' | 'Control' | 'Administracion';
  description: string;
  actions: ('view' | 'create' | 'edit' | 'delete' | 'approve' | 'export')[];
  routes?: string[];
}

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
    code: 'purchases',
    name: 'Compras & Proveedores',
    category: 'Operaciones',
    description: 'Directorio de suplidores, órdenes de compra, recepciones de mercancía y pagos a proveedores.',
    actions: ['view', 'create', 'edit', 'delete', 'export'],
    routes: ['/purchases', '/purchases/suppliers', '/purchases/receipts', '/payments']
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
    code: 'company',
    name: 'Empresa & Equipo',
    category: 'Administracion',
    description: 'Configuración fiscal del tenant (RNC/Razón Social), gestión de usuarios, creación de roles y matriz RBAC.',
    actions: ['view', 'create', 'edit', 'delete'],
    routes: ['/users', '/admin/roles', '/admin/roles/matrix', '/company/settings']
  }
];
