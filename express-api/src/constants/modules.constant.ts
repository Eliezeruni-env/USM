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
    section: "Operaciones Comerciales & Ventas",
    items: [
      {
        id: "sales",
        name: "Ventas Mostrador / POS",
        route: "/sales",
        icon: "cil-cart",
        moduleCode: "sales",
        description: "Punto de Venta (POS), registro de ventas mostrador y pedidos (/sales, /pos)",
        section: "Operaciones Comerciales & Ventas"
      },
      {
        id: "sales-corporate",
        name: "Ventas Corporativas B2B",
        route: "/sales/corporate",
        icon: "cil-briefcase",
        moduleCode: "sales.corporate",
        description: "Gestión de clientes corporativos, RNC fiscal y límites de crédito (/sales/corporate)",
        section: "Operaciones Comerciales & Ventas"
      },
      {
        id: "sales-distribution",
        name: "Rutas de Distribución",
        route: "/sales/distribution",
        icon: "cil-truck",
        moduleCode: "sales.distribution",
        description: "Rutas de distribución, hojas de carga y liquidación a caja (/sales/distribution)",
        section: "Operaciones Comerciales & Ventas"
      },
      {
        id: "products-detail-sales",
        name: "Venta Fraccionada / Menudeo en POS",
        route: "/products/detail-sales",
        icon: "cil-balance-scale",
        moduleCode: "products.detail_sales",
        description: "Venta por valor monetario o por fracciones de medida (/products/detail-sales)",
        section: "Operaciones Comerciales & Ventas"
      },
      {
        id: "billing",
        name: "Facturación & NCF",
        route: "/billing",
        icon: "cil-notes",
        moduleCode: "billing",
        description: "Facturación fiscal, emisión de comprobantes NCF (B01, B02, B14, B15) (/billing)",
        section: "Operaciones Comerciales & Ventas"
      },
      {
        id: "billing-reports-dgii",
        name: "Reportes Fiscales DGII",
        route: "/billing/reports",
        icon: "cil-file",
        moduleCode: "reports",
        description: "Reportes fiscales para DGII formatos 606, 607 y 608 (/billing/reports)",
        section: "Operaciones Comerciales & Ventas"
      },
      {
        id: "credit-notes",
        name: "Notas de Crédito y Devoluciones",
        route: "/credit-notes",
        icon: "cil-description",
        moduleCode: "billing",
        description: "Devoluciones de mercancía y emisión de notas de crédito fiscales (/credit-notes)",
        section: "Operaciones Comerciales & Ventas"
      },
      {
        id: "customers",
        name: "Directorio de Clientes",
        route: "/customers",
        icon: "cil-user",
        moduleCode: "customers",
        description: "Directorio de clientes, RNC/Cédula, contacto y condiciones comerciales (/customers)",
        section: "Operaciones Comerciales & Ventas"
      },
      {
        id: "services",
        name: "Catálogo de Servicios",
        route: "/services",
        icon: "cil-briefcase",
        moduleCode: "sales",
        description: "Catálogo y facturación de servicios profesionales o mano de obra (/services)",
        section: "Operaciones Comerciales & Ventas"
      }
    ]
  },
  {
    section: "Agenda & Citas Médicas / Servicios",
    items: [
      {
        id: "appointments",
        name: "Panel Principal de Agenda",
        route: "/agenda/dashboard",
        icon: "cil-speedometer",
        moduleCode: "appointments",
        description: "Dashboard de citas del día, métricas de ocupación e ingresos (/agenda/dashboard)",
        section: "Agenda & Citas Médicas / Servicios"
      },
      {
        id: "appointments-calendar",
        name: "Calendario de Citas",
        route: "/agenda/calendar",
        icon: "cil-calendar",
        moduleCode: "appointments",
        description: "Vista de calendario semanal/mensual, reservas y agendamiento interactivo (/agenda/calendar)",
        section: "Agenda & Citas Médicas / Servicios"
      },
      {
        id: "appointments-reservations",
        name: "Bandeja de Reservas y Solicitudes",
        route: "/agenda/reservations",
        icon: "cil-task",
        moduleCode: "appointments",
        description: "Aprobación, reprogramación y seguimiento de solicitudes de citas (/agenda/reservations)",
        section: "Agenda & Citas Médicas / Servicios"
      },
      {
        id: "appointments-clients",
        name: "Clientes de Agenda & Historial",
        route: "/agenda/clients",
        icon: "cil-user",
        moduleCode: "appointments",
        description: "Directorio de pacientes/clientes y ficha de citas previas (/agenda/clients)",
        section: "Agenda & Citas Médicas / Servicios"
      },
      {
        id: "appointments-booking-page",
        name: "Portal Público de Reservas Online",
        route: "/agenda/booking-page",
        icon: "cil-globe-alt",
        moduleCode: "appointments",
        description: "Página web de reservas online para clientes con link personalizado (/agenda/booking-page)",
        section: "Agenda & Citas Médicas / Servicios"
      },
      {
        id: "appointments-services",
        name: "Servicios Reservables & Tarifas",
        route: "/agenda/services",
        icon: "cil-briefcase",
        moduleCode: "appointments",
        description: "Configuración de servicios, duración en minutos, precios y tiempos de buffer (/agenda/services)",
        section: "Agenda & Citas Médicas / Servicios"
      },
      {
        id: "appointments-professionals",
        name: "Personal, Especialistas & Horarios",
        route: "/agenda/professionals",
        icon: "cil-people",
        moduleCode: "appointments",
        description: "Especialistas, doctores o técnicos con turnos semanales y excepciones (/agenda/professionals)",
        section: "Agenda & Citas Médicas / Servicios"
      },
      {
        id: "appointments-reports",
        name: "Reportes & Analítica de Citas",
        route: "/agenda/reports",
        icon: "cil-chart-line",
        moduleCode: "appointments",
        description: "Reportes de ingresos por especialista, tasas de inasistencia (no-show) y cancelaciones (/agenda/reports)",
        section: "Agenda & Citas Médicas / Servicios"
      },
      {
        id: "appointments-settings",
        name: "Configuración de Agenda & Políticas",
        route: "/agenda/settings",
        icon: "cil-settings",
        moduleCode: "appointments",
        description: "Reglas de anticipación de reservas, cancelaciones y recordatorios (/agenda/settings)",
        section: "Agenda & Citas Médicas / Servicios"
      }
    ]
  },
  {
    section: "Control Financiero & Caja",
    items: [
      {
        id: "cash-register",
        name: "Control de Caja y Turnos",
        route: "/cash-register",
        icon: "cil-calculator",
        moduleCode: "cashregister",
        description: "Apertura de turno, movimientos de efectivo y cuadre de caja (/cash-register)",
        section: "Control Financiero & Caja"
      },
      {
        id: "fraud-guardian",
        name: "El Guardián Antirrobo / Auditoría Forense 🛡️",
        route: "/cash-register/fraud-guardian",
        icon: "cil-shield-alt",
        moduleCode: "audit",
        description: "Auditoría en tiempo real de apertura de gaveta y retiros inusuales (/cash-register/fraud-guardian)",
        section: "Control Financiero & Caja"
      },
      {
        id: "receivables",
        name: "Cuentas por Cobrar",
        route: "/receivables",
        icon: "cil-dollar",
        moduleCode: "receivables",
        description: "Cuentas por cobrar a clientes, cobros parciales y límites de crédito (/receivables)",
        section: "Control Financiero & Caja"
      },
      {
        id: "bank-reconciliation",
        name: "Conciliación Bancaria de Transferencias",
        route: "/sales/bank-reconciliation",
        icon: "cil-bank",
        moduleCode: "bank-reconciliation",
        description: "Auditoría y conciliación de depósitos bancarios (Popular, BHD, Banreservas) contra ventas del POS (/sales/bank-reconciliation)",
        section: "Control Financiero & Caja"
      }
    ]
  },
  {
    section: "Inventario & Almacenes",
    items: [
      {
        id: "products",
        name: "Catálogo de Productos",
        route: "/products",
        icon: "cil-layers",
        moduleCode: "inventory",
        description: "Maestro de artículos, precios, códigos de barra, costos e ITBIS (/products)",
        section: "Inventario & Almacenes"
      },
      {
        id: "products-settings",
        name: "Categorías y Configuración de Productos",
        route: "/products/settings",
        icon: "cil-settings",
        moduleCode: "inventory",
        description: "Categorías, familias de productos, marcas y unidades de medida (/products/settings)",
        section: "Inventario & Almacenes"
      },
      {
        id: "inventory-stock",
        name: "Consulta de Existencias / Stock",
        route: "/inventory/stock",
        icon: "cil-storage",
        moduleCode: "inventory",
        description: "Existencias por almacén, alertas de inventario mínimo y rotación (/inventory/stock)",
        section: "Inventario & Almacenes"
      },
      {
        id: "inventory-entries",
        name: "Entradas de Almacén",
        route: "/inventory/entries",
        icon: "cil-arrow-right",
        moduleCode: "inventory",
        description: "Registro de ingresos de mercancía por compras o ajustes (/inventory/entries)",
        section: "Inventario & Almacenes"
      },
      {
        id: "inventory-outlets",
        name: "Salidas de Almacén",
        route: "/inventory/outlets",
        icon: "cil-arrow-left",
        moduleCode: "inventory",
        description: "Mermas, consumos internos y bajas de inventario (/inventory/outlets)",
        section: "Inventario & Almacenes"
      },
      {
        id: "inventory-transfers",
        name: "Transferencias entre Almacenes",
        route: "/inventory/transfers",
        icon: "cil-swap-horizontal",
        moduleCode: "inventory",
        description: "Traslados de stock entre sucursales o depósitos (/inventory/transfers)",
        section: "Inventario & Almacenes"
      },
      {
        id: "inventory-warehouses",
        name: "Almacenes & Depósitos",
        route: "/inventory/warehouses",
        icon: "cil-home",
        moduleCode: "inventory",
        description: "Creación y administración de ubicaciones físicas y bodegas (/inventory/warehouses)",
        section: "Inventario & Almacenes"
      },
      {
        id: "inventory-manage-requests",
        name: "Bandeja de Autorizaciones de Stock",
        route: "/inventory/manage-requests",
        icon: "cil-check-circle",
        moduleCode: "audit",
        description: "Autorizaciones y visto bueno de movimientos de inventario (/inventory/manage-requests)",
        section: "Inventario & Almacenes"
      },
      {
        id: "inventory-intelligence",
        name: "Punto de Reorden & Inteligencia de Reposición",
        route: "/inventory/intelligence",
        icon: "cil-chart",
        moduleCode: "inventory-stock",
        description: "Cálculo automático de ROP, días de cobertura, inventario muerto y sugerencias de compra (/inventory/intelligence)",
        section: "Inventario & Almacenes"
      },
      {
        id: "inventory-lot-expiration",
        name: "Control de Lotes & Vencimientos (FEFO)",
        route: "/inventory/lot-expiration",
        icon: "cil-calendar",
        moduleCode: "inventory-stock",
        description: "Semáforo sanitario de vencimiento a 15/30/60 días y rotación de mercancía perecedera (/inventory/lot-expiration)",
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
        description: "Directorio de suplidores, RNC fiscal y condiciones comerciales (/purchases/suppliers)",
        section: "Compras & Proveedores"
      },
      {
        id: "purchases-orders",
        name: "Órdenes de Compra",
        route: "/purchases",
        icon: "cil-truck",
        moduleCode: "purchases",
        description: "Creación y seguimiento de órdenes de compra a proveedores (/purchases)",
        section: "Compras & Proveedores"
      },
      {
        id: "purchases-receipts",
        name: "Recepciones de Mercancía",
        route: "/purchases/receipts",
        icon: "cil-task",
        moduleCode: "purchases",
        description: "Recepción física de mercancía contra órdenes de compra (/purchases/receipts)",
        section: "Compras & Proveedores"
      },
      {
        id: "payments",
        name: "Pagos a Proveedores",
        route: "/payments",
        icon: "cil-credit-card",
        moduleCode: "purchases",
        description: "Registro de pagos y egresos a proveedores (/payments)",
        section: "Compras & Proveedores"
      }
    ]
  },
  {
    section: "Principal & Métricas",
    items: [
      {
        id: "dashboard",
        name: "Dashboard Principal",
        route: "/dashboard",
        icon: "cil-speedometer",
        moduleCode: "dashboard",
        description: "Tablero general de métricas en vivo y resumen ejecutivo (/dashboard)",
        section: "Principal & Métricas"
      },
      {
        id: "metrics",
        name: "Métricas Financieras Globales",
        route: "/metrics",
        icon: "cil-chart-pie",
        moduleCode: "reports",
        description: "Analítica comercial, gráficos de ingresos y rendimiento financiero (/metrics)",
        section: "Principal & Métricas"
      },
      {
        id: "mobile-pos",
        name: "Vista Móvil / POS PWA",
        route: "/mobile",
        icon: "cil-devices",
        moduleCode: "mobile-pos",
        description: "Terminal móvil ejecutiva y POS táctil para teléfonos y tablets (/mobile)",
        section: "Principal & Métricas"
      }
    ]
  },
  {
    section: "Funcionalidades & Botones de Caja POS",
    items: [
      {
        id: "pos-sound",
        name: "Sonido / Beeps POS",
        route: "/pos",
        icon: "cil-volume-high",
        moduleCode: "pos-sound",
        description: "Permite activar o silenciar las alertas auditivas y beeps del escáner en POS",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-autoprint",
        name: "Auto-imprimir Ticket",
        route: "/pos",
        icon: "cil-print",
        moduleCode: "pos-autoprint",
        description: "Interruptor para auto-impresión de ticket térmico al cobrar una venta",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-void-history",
        name: "Historial y Anulación Rápida",
        route: "/pos",
        icon: "cil-history",
        moduleCode: "pos-void-history",
        description: "Botón para consultar historial de ventas del turno y anular tickets",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-ticket-config",
        name: "Datos de Ticket Térmico",
        route: "/pos",
        icon: "cil-notes",
        moduleCode: "pos-ticket-config",
        description: "Configurar encabezado, RNC, dirección y pie de página del ticket",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-barcodes",
        name: "Generador de Códigos de Barra",
        route: "/pos",
        icon: "cil-barcode",
        moduleCode: "pos-barcodes",
        description: "Descargar o imprimir planilla de códigos de barra para productos",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-compact-mode",
        name: "Modo Cajero Compacto",
        route: "/pos",
        icon: "cil-screen-desktop",
        moduleCode: "pos-compact-mode",
        description: "Alternar modo compacto para pantallas táctiles de 15 pulgadas o 1366x768",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-shortcuts",
        name: "Guía de Atajos de Teclado (F1)",
        route: "/pos",
        icon: "cil-keyboard",
        moduleCode: "pos-shortcuts",
        description: "Ventana con atajos de teclado rápido para cajeros (F1)",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-calculator",
        name: "Calculadora de Caja (F3)",
        route: "/pos",
        icon: "cil-calculator",
        moduleCode: "pos-calculator",
        description: "Calculadora rápida integrada en la pantalla de cobro (F3)",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-held-sales",
        name: "Ventas en Espera y Pausar (F8/F9)",
        route: "/pos",
        icon: "cil-media-pause",
        moduleCode: "pos-held-sales",
        description: "Poner ventas en espera y pausar carritos para atender a otro cliente",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-reprint",
        name: "Reimprimir Último Ticket",
        route: "/pos",
        icon: "cil-print",
        moduleCode: "pos-reprint",
        description: "Reimprimir copia del comprobante de la última venta efectuada",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-open-drawer",
        name: "Apertura Manual de Gaveta",
        route: "/pos",
        icon: "cil-lock-unlocked",
        moduleCode: "pos-open-drawer",
        description: "Botón para enviar pulso de apertura a la gaveta de dinero",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-clear-cart",
        name: "Limpiar Carrito (F5)",
        route: "/pos",
        icon: "cil-trash",
        moduleCode: "pos-clear-cart",
        description: "Vaciar todos los artículos del carrito actual de venta (F5)",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-configure-ncf",
        name: "Configurar Comprobante Fiscal / Cliente (Paso 2)",
        route: "/pos",
        icon: "cil-file",
        moduleCode: "pos-configure-ncf",
        description: "Si se desactiva, se elimina el Paso 2 del cobro y se pasa directo a e-CF",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-quick-receivables",
        name: "Cobro Rápido de CxC (Abonos en POS)",
        route: "/pos",
        icon: "cil-dollar",
        moduleCode: "pos-quick-receivables",
        description: "Botón directo en cabecera de caja para recibir abonos de clientes y emitir recibo térmico",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-supervisor-pin",
        name: "PIN de Supervisor Antifraude",
        route: "/pos",
        icon: "cil-lock-locked",
        moduleCode: "pos-supervisor-pin",
        description: "Solicitar clave de autorización para descuentos mayores al 15% o vaciado de carrito",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-global-scanner",
        name: "Escaneo Global con Pistola USB/Bluetooth",
        route: "/pos",
        icon: "cil-barcode",
        moduleCode: "pos-global-scanner",
        description: "Lectura omnipresente de códigos de barra desde cualquier parte de la pantalla",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-quotations",
        name: "Cotizaciones / Proformas a 1 Clic",
        route: "/pos",
        icon: "cil-description",
        moduleCode: "pos-quotations",
        description: "Emisión de presupuestos con validez y conversión inmediata a venta en el mostrador",
        section: "Funcionalidades & Botones de Caja POS"
      },
      {
        id: "pos-digital-signature",
        name: "Firma Digital Táctil de Conduce",
        route: "/pos",
        icon: "cil-pencil",
        moduleCode: "pos-digital-signature",
        description: "Padrón táctil en pantalla para firma digital del cliente en ventas a crédito o entregas",
        section: "Funcionalidades & Botones de Caja POS"
      }
    ]
  },
  {
    section: "Administración & Configuración",
    items: [
      {
        id: "profile",
        name: "Perfil de Usuario",
        route: "/profile",
        icon: "cil-user",
        moduleCode: "profile",
        description: "Datos de cuenta, contraseña y preferencias personales (Siempre accesible)",
        section: "Administración & Configuración"
      },
      {
        id: "users",
        name: "Gestión de Usuarios y Equipo",
        route: "/users",
        icon: "cil-people",
        moduleCode: "users",
        description: "Creación y administración de empleados asignados al tenant (/users)",
        section: "Administración & Configuración"
      },
      {
        id: "admin-roles",
        name: "Roles y Permisos",
        route: "/admin/roles",
        icon: "cil-shield-alt",
        moduleCode: "admin-roles",
        description: "Configuración de roles y niveles de acceso (/admin/roles)",
        section: "Administración & Configuración"
      },
      {
        id: "admin-roles-matrix",
        name: "Matriz de Permisos",
        route: "/admin/roles/matrix",
        icon: "cil-grid",
        moduleCode: "admin-roles",
        description: "Matriz RBAC granular de permisos por módulo y acción (/admin/roles/matrix)",
        section: "Administración & Configuración"
      },
      {
        id: "admin-approvals",
        name: "Bandeja de Aprobaciones Administrativas",
        route: "/admin/approvals",
        icon: "cil-check",
        moduleCode: "admin-approvals",
        description: "Bandeja centralizada de autorizaciones pendientes de supervisión (/admin/approvals)",
        section: "Administración & Configuración"
      },
      {
        id: "company-settings",
        name: "Configuración de Empresa",
        route: "/company/settings",
        icon: "cil-building",
        moduleCode: "company-settings",
        description: "Datos fiscales, RNC, dirección, logo y parámetros de operación (/company/settings)",
        section: "Administración & Configuración"
      },
      {
        id: "system-language",
        name: "Selector de Idioma",
        route: "/dashboard",
        icon: "cil-language",
        moduleCode: "system-language",
        description: "Permite al usuario cambiar el idioma de la plataforma (Español / Inglés)",
        section: "Administración & Configuración"
      },
      {
        id: "system-theme",
        name: "Selector Modo Claro / Oscuro",
        route: "/dashboard",
        icon: "cil-moon",
        moduleCode: "system-theme",
        description: "Permite al usuario alternar entre el tema visual claro y oscuro",
        section: "Administración & Configuración"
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
    description: 'Punto de Venta (POS), facturación rápida, cotizaciones y servicios.',
    actions: ['view', 'create', 'edit', 'delete', 'export'],
    routes: ['/sales', '/sales/quick-sale', '/services']
  },
  {
    code: 'mobile-pos',
    name: 'Vista Móvil / POS PWA',
    category: 'Comercial',
    description: 'Terminal móvil ejecutiva y POS táctil para teléfonos y tablets (/mobile)',
    actions: ['view', 'create', 'edit'],
    routes: ['/mobile']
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
    code: 'bank-reconciliation',
    name: 'Conciliación Bancaria',
    category: 'Finanzas',
    description: 'Conciliación y auditoría de transferencias y depósitos bancarios.',
    actions: ['view', 'edit', 'approve', 'export'],
    routes: ['/sales/bank-reconciliation']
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
    code: 'inventory-intelligence',
    name: 'Punto de Reorden & Compras',
    category: 'Operaciones',
    description: 'Inteligencia de inventario, stock mínimo y reposición automática.',
    actions: ['view', 'export'],
    routes: ['/inventory/intelligence']
  },
  {
    code: 'inventory-lot-expiration',
    name: 'Control de Lotes & Vencimientos (FEFO)',
    category: 'Operaciones',
    description: 'Semáforo sanitario de vencimientos y rotación por caducidad.',
    actions: ['view', 'export'],
    routes: ['/inventory/lot-expiration']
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
  },
  {
    code: 'appointments',
    name: 'Agenda & Citas Médicas / Servicios',
    category: 'Operaciones',
    description: 'Módulo integral de agendamiento de citas, reservas online públicas, especialistas, horarios y facturación integrada.',
    actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'],
    routes: ['/agenda/dashboard', '/agenda/calendar', '/agenda/reservations', '/agenda/clients', '/agenda/booking-page', '/agenda/services', '/agenda/professionals', '/agenda/reports', '/agenda/settings']
  }
];

export const DEFAULT_ROLE_MODULES: Record<string, string[]> = {
  SuperAdmin: CUADRE_ENV_ALL_ITEMS.map((item) => item.id),
  Admin: CUADRE_ENV_ALL_ITEMS.map((item) => item.id),
  Administrador: CUADRE_ENV_ALL_ITEMS.map((item) => item.id),
  CompanyAdmin: CUADRE_ENV_ALL_ITEMS.map((item) => item.id),
  Supervisor: [
    'dashboard', 'metrics', 'mobile-pos', 'sales', 'sales-corporate', 'billing', 'cash-register', 'fraud-guardian',
    'receivables', 'bank-reconciliation', 'customers', 'appointments', 'appointments-calendar', 'appointments-reservations',
    'appointments-clients', 'appointments-booking-page', 'appointments-services', 'appointments-professionals', 'appointments-reports',
    'inventory-stock', 'inventory-entries', 'inventory-outlets',
    'inventory-transfers', 'inventory-warehouses', 'inventory-manage-requests', 'inventory-intelligence', 'inventory-lot-expiration',
    'products', 'products-detail-sales', 'purchases-suppliers', 'purchases-orders', 'purchases-receipts', 'profile', 'admin-approvals',
    'pos-quick-receivables', 'pos-quotations', 'pos-supervisor-pin'
  ],
  Cajero: [
    'dashboard', 'sales', 'mobile-pos', 'billing', 'services', 'cash-register', 'receivables',
    'credit-notes', 'customers', 'products', 'products-detail-sales', 'profile',
    'pos-quick-receivables', 'pos-global-scanner', 'pos-quotations', 'pos-digital-signature'
  ],
  Vendedor: [
    'dashboard', 'sales', 'mobile-pos', 'services', 'customers', 'products', 'products-detail-sales',
    'inventory-stock', 'profile', 'pos-quotations', 'pos-global-scanner'
  ],
  Almacenista: [
    'dashboard', 'products', 'products-settings', 'inventory-stock', 'inventory-entries', 'inventory-outlets',
    'inventory-transfers', 'inventory-warehouses', 'inventory-manage-requests', 'inventory-intelligence', 'inventory-lot-expiration',
    'purchases-suppliers', 'purchases-orders', 'purchases-receipts', 'profile'
  ],
  'Surtidor / Chofer de Reparto': [
    'sales-distribution', 'profile'
  ]
};
