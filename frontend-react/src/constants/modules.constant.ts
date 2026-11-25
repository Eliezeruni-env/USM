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
    section: "Operaciones comerciales y ventas",
    items: [
      {
        id: "sales",
        name: "Ventas mostrador / POS",
        route: "/sales",
        icon: "cil-cart",
        moduleCode: "sales",
        description: "Punto de Venta (POS), registro de ventas mostrador y pedidos (/sales, /pos)",
        section: "Operaciones comerciales y ventas"
      },
      {
        id: "sales-corporate",
        name: "Ventas corporativas B2B",
        route: "/sales/corporate",
        icon: "cil-briefcase",
        moduleCode: "sales.corporate",
        description: "Gestión de clientes corporativos, RNC fiscal y límites de crédito (/sales/corporate)",
        section: "Operaciones comerciales y ventas"
      },
      {
        id: "sales-distribution",
        name: "Rutas de distribución",
        route: "/sales/distribution",
        icon: "cil-truck",
        moduleCode: "sales.distribution",
        description: "Rutas de distribución, hojas de carga y liquidación a caja (/sales/distribution)",
        section: "Operaciones comerciales y ventas"
      },
      {
        id: "products-detail-sales",
        name: "Venta fraccionada",
        route: "/products/detail-sales",
        icon: "cil-balance-scale",
        moduleCode: "products.detail_sales",
        description: "Venta por valor monetario o por fracciones de medida (/products/detail-sales)",
        section: "Operaciones comerciales y ventas"
      },
      {
        id: "customers",
        name: "Clientes",
        route: "/customers",
        icon: "cil-user",
        moduleCode: "customers",
        description: "Directorio de clientes, RNC/Cédula, contacto y condiciones comerciales (/customers)",
        section: "Operaciones comerciales y ventas"
      },
      {
        id: "receivables",
        name: "Cuentas por cobrar",
        route: "/receivables",
        icon: "cil-dollar",
        moduleCode: "receivables",
        description: "Cuentas por cobrar a clientes, cobros parciales y límites de crédito (/receivables)",
        section: "Operaciones comerciales y ventas"
      },
      {
        id: "quotations",
        name: "Cotizaciones",
        route: "/quotations",
        icon: "cil-description",
        moduleCode: "quotations",
        description: "Emisión y seguimiento de cotizaciones y proformas comerciales (/quotations)",
        section: "Operaciones comerciales y ventas"
      },
      {
        id: "credit-notes",
        name: "Notas de crédito",
        route: "/credit-notes",
        icon: "cil-description",
        moduleCode: "billing",
        description: "Devoluciones de mercancía y emisión de notas de crédito fiscales (/credit-notes)",
        section: "Operaciones comerciales y ventas"
      },
      {
        id: "services",
        name: "Servicios",
        route: "/services",
        icon: "cil-briefcase",
        moduleCode: "sales",
        description: "Catálogo y facturación de servicios profesionales o mano de obra (/services)",
        section: "Operaciones comerciales y ventas"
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
    section: "Control financiero y caja",
    items: [
      {
        id: "cash-register",
        name: "Control de caja y turnos",
        route: "/cash-register",
        icon: "cil-calculator",
        moduleCode: "cashregister",
        description: "Apertura de turno, movimientos de efectivo y cuadre de caja (/cash-register)",
        section: "Control financiero y caja"
      },
      {
        id: "fraud-guardian",
        name: "El Guardián Antirrobo / Auditoría Forense 🛡️",
        route: "/cash-register/fraud-guardian",
        icon: "cil-shield-alt",
        moduleCode: "audit",
        description: "Auditoría en tiempo real de apertura de gaveta y retiros inusuales (/cash-register/fraud-guardian)",
        section: "Control financiero y caja"
      },
      {
        id: "billing",
        name: "Facturación & NCF",
        route: "/billing",
        icon: "cil-notes",
        moduleCode: "billing",
        description: "Facturación fiscal, emisión de comprobantes NCF (B01, B02, B14, B15) (/billing)",
        section: "Control financiero y caja"
      },
      {
        id: "bank-reconciliation",
        name: "Conciliación bancaria de transferencias",
        route: "/sales/bank-reconciliation",
        icon: "cil-bank",
        moduleCode: "bank-reconciliation",
        description: "Auditoría y conciliación de depósitos bancarios (Popular, BHD, Banreservas) contra ventas del POS (/sales/bank-reconciliation)",
        section: "Control financiero y caja"
      }
    ]
  },
  {
    section: "Inventario y almacenes",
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
    } else if (id === 'billing-reports-dgii') {
      itemIds.push('billing');
    } else if (id === 'pos-quotations' && allItemIds.has('quotations')) {
      itemIds.push('quotations');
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
  Administrador: CUADRE_ENV_ALL_ITEMS.map((item) => item.id),
  CompanyAdmin: CUADRE_ENV_ALL_ITEMS.map((item) => item.id),
  Supervisor: [
    'dashboard', 'metrics', 'mobile-pos', 'sales', 'sales-corporate', 'billing', 'cash-register', 'fraud-guardian',
    'receivables', 'customers', 'appointments', 'appointments-calendar', 'appointments-reservations',
    'appointments-clients', 'appointments-booking-page', 'appointments-services', 'appointments-professionals', 'appointments-reports',
    'inventory-stock', 'inventory-entries', 'inventory-outlets',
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
  Almacenista: [
    'dashboard', 'products', 'products-settings', 'inventory-stock', 'inventory-entries', 'inventory-outlets',
    'inventory-transfers', 'inventory-warehouses', 'inventory-manage-requests', 'purchases-suppliers',
    'purchases-orders', 'purchases-receipts', 'profile'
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
    id: 'appointments-citas',
    name: 'Plan Citas, Estética & Consultorios',
    badge: '📅 Agenda & Citas',
    tagline: 'Citas, especialistas y reservas online',
    description: 'Especial para clínicas, salones de belleza, spas, consultorios médicos y servicios por cita con portal web público.',
    color: '#0284C7',
    bg: '#F0F9FF',
    border: '#BAE6FD',
    moduleIds: [
      'dashboard', 'appointments', 'appointments-calendar', 'appointments-reservations',
      'appointments-clients', 'appointments-booking-page', 'appointments-services',
      'appointments-professionals', 'appointments-reports', 'appointments-settings',
      'billing', 'cash-register', 'customers', 'services', 'profile'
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

