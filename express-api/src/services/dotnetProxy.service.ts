// @ts-nocheck
// Servicio de integración con el API principal, que es dueño de la base de datos.
import jwt from "jsonwebtoken";
import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import os from "os";
import bcrypt from "bcryptjs";
import { emailService } from "./email.service";
import { logger } from "../utils/logger";
import { config } from "../config/env";
import { rbacService } from "./rbac.service";
import { sessionService } from "./session.service";

const DOTNET_API_URL = config.dotnetApiUrl;
const DOTNET_JWT_KEY =
  process.env.DOTNET_JWT_KEY ||
  "dev-local-key-please-change-in-production-32chars!";
const DOTNET_JWT_ISSUER = process.env.DOTNET_JWT_ISSUER || "onion-api";
const DOTNET_JWT_AUDIENCE =
  process.env.DOTNET_JWT_AUDIENCE || "onion-api-audience";

function getBackendToken(incomingUser?: any) {
  if (process.env.SAAS_API_TOKEN) return process.env.SAAS_API_TOKEN;
  try {
    const payload = {
      sub: String(incomingUser?.id || incomingUser?.sub || "0"),
      "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier":
        String(incomingUser?.id || incomingUser?.sub || "0"),
      "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress":
        incomingUser?.email || "admin@cuadre.com",
      email: incomingUser?.email || "admin@cuadre.com",
      role: "SuperAdmin",
      "http://schemas.microsoft.com/ws/2008/06/identity/claims/role": "SuperAdmin",
      isSuperUser: "true",
      CompanyId: 0,
      companyId: 0,
      permissions: [
        "Company.Edit",
        "User.Manage",
        "User.View",
        "User.Create",
        "User.Edit",
        "User.Delete",
      ],
    };

    return jwt.sign(payload, DOTNET_JWT_KEY, {
      issuer: DOTNET_JWT_ISSUER,
      audience: DOTNET_JWT_AUDIENCE,
      expiresIn: "8h",
    });
  } catch (err: any) {
    logger.warn(
      { err: err.message },
      "[DotnetProxy] Error firmando token para .NET",
    );
    return null;
  }
}

const projectsList = [
  {
    id: "PRJ-CUADRE",
    name: "CuadreEnv SaaS",
    shortName: "CuadreEnv",
    description: "Control de caja, arqueo ciego y cierres Z fiscales",
    icon: "cash-register",
    price: 49,
    currency: "USD",
    badgeColor: "#4B3FDE",
  },
];

// Almacén en memoria de respaldo
let deletedMockUsers = [];
export let mockUsers = [
  {
    id: 1,
    firstName: "Admin",
    lastName: "Principal",
    fullName: "Admin Principal",
    email: "admin@cuadreenv.com",
    userName: "admin",
    phoneNumber: "(809) 555-0101",
    identification: "001-1234567-8",
    birthDate: "1988-04-15",
    gender: "Masculino",
    role: "Admin",
    companyId: 1,
    companyName: "CuadreEnv, SRL",
    active: true,
    lastLoginAt: new Date().toISOString(),
    creationDate: "2026-01-10T08:00:00Z",
    createBy: "System",
    modificationDate: null,
    modifiedBy: null,
    plan: {
      name: "Enterprise",
      price: 199,
      currency: "USD",
      billingCycle: "mensual",
      status: "paid",
      nextBillingDate: "2026-10-01",
      lastPaymentDate: "2026-09-01",
    },
    assignedProjects: [
      {
        projectId: "PRJ-CUADRE",
        projectName: "CuadreEnv SaaS",
        price: 49,
        status: "active",
        assignedAt: "2026-01-10T08:00:00Z",
      },
    ],
  },
  {
    id: 2,
    firstName: "Wendy",
    lastName: "Ferreira",
    fullName: "Wendy Ferreira",
    email: "wendy@cuadreenv.com",
    userName: "wendy.ferreira",
    phoneNumber: "(809) 555-0102",
    identification: "001-2345678-9",
    birthDate: "1995-09-20",
    gender: "Femenino",
    role: "Cajero",
    companyId: 2,
    companyName: "Sucursal Este",
    active: true,
    lastLoginAt: new Date(Date.now() - 86400000).toISOString(),
    creationDate: "2026-02-01T10:30:00Z",
    createBy: "1",
    modificationDate: null,
    modifiedBy: null,
    plan: {
      name: "Pro",
      price: 79,
      currency: "USD",
      billingCycle: "mensual",
      status: "paid",
      nextBillingDate: "2026-09-25",
      lastPaymentDate: "2026-08-25",
    },
    assignedProjects: [
      {
        projectId: "PRJ-CUADRE",
        projectName: "CuadreEnv SaaS",
        price: 49,
        status: "active",
        assignedAt: "2026-02-01T10:30:00Z",
      },
    ],
  },
  {
    id: 3,
    firstName: "Ramón",
    lastName: "Cabrera",
    fullName: "Ramón Cabrera",
    email: "ramon@cuadreenv.com",
    userName: "ramon.cabrera",
    phoneNumber: "(809) 555-0103",
    identification: "001-3456789-0",
    birthDate: "1992-11-12",
    gender: "Masculino",
    role: "Vendedor",
    companyId: 3,
    companyName: "Almacén Central",
    active: false, // BLOQUEADO: Mora de 22 días (> 5 días de gracia reglamentarios)
    lastLoginAt: "2026-09-02T08:30:00Z",
    creationDate: "2026-02-15T14:20:00Z",
    createBy: "1",
    modificationDate: null,
    modifiedBy: null,
    plan: {
      name: "Básico",
      price: 29,
      currency: "USD",
      billingCycle: "mensual",
      status: "blocked",
      nextBillingDate: "2026-08-15",
      lastPaymentDate: "2026-07-15",
      daysOverdue: 22,
      amountOwed: 29,
      accessBlocked: true,
      blockReason:
        "Acceso bloqueado: superó los 5 días de gracia por falta de pago.",
    },
    assignedProjects: [
      {
        projectId: "PRJ-CUADRE",
        projectName: "CuadreEnv SaaS",
        price: 49,
        status: "blocked",
        assignedAt: "2026-02-15T14:20:00Z",
      },
    ],
  },
  {
    id: 4,
    firstName: "Yina",
    lastName: "Almonte",
    fullName: "Yina Almonte",
    email: "yina@cuadreenv.com",
    userName: "yina.almonte",
    phoneNumber: "(809) 555-0104",
    identification: "001-4567890-1",
    birthDate: "1990-06-30",
    gender: "Femenino",
    role: "Supervisor",
    companyId: 2,
    companyName: "Sucursal Este",
    active: false,
    lastLoginAt: "2026-08-18T16:00:00Z",
    creationDate: "2026-03-01T09:15:00Z",
    createBy: "1",
    modificationDate: "2026-08-20T11:00:00Z",
    modifiedBy: "1",
    plan: {
      name: "Pro",
      price: 79,
      currency: "USD",
      billingCycle: "mensual",
      status: "pending",
      nextBillingDate: "2026-09-10",
      lastPaymentDate: "2026-08-10",
    },
    assignedProjects: [
      {
        projectId: "PRJ-CUADRE",
        projectName: "CuadreEnv SaaS",
        price: 49,
        status: "pending",
        assignedAt: "2026-03-01T09:15:00Z",
      },
    ],
  },
];

const availablePlans = [
  { name: "Básico", price: 29, currency: "USD", billingCycle: "mensual" },
  { name: "Pro", price: 79, currency: "USD", billingCycle: "mensual" },
  { name: "Enterprise", price: 199, currency: "USD", billingCycle: "mensual" },
];

for (let i = 5; i <= 18; i++) {
  const roles = ["Cajero", "Vendedor", "Supervisor", "Admin"];
  const companies = [
    { id: 1, name: "CuadreEnv, SRL" },
    { id: 2, name: "Sucursal Este" },
    { id: 3, name: "Almacén Central" },
  ];
  const role = roles[(i - 1) % roles.length];
  const comp = companies[(i - 1) % companies.length];
  const planTemplate = availablePlans[(i - 1) % availablePlans.length];

  // Configuración de morosidad y período de gracia (5 días)
  const isBlockedMoroso = i === 12; // Atraso > 5 días -> Bloqueado
  const isInGrace = i === 7; // Atraso <= 5 días -> En Gracia (3 días vencido, quedan 2)
  const isRegularInactive = i === 8 || i === 14;

  let active = !isBlockedMoroso && !isRegularInactive;
  let planStatus = "paid";
  let planOverdueData = {};

  if (isBlockedMoroso) {
    planStatus = "blocked";
    active = false;
    planOverdueData = {
      daysOverdue: 14,
      amountOwed: planTemplate.price,
      accessBlocked: true,
      blockReason: "Acceso suspendido: superó los 5 días de gracia por mora.",
    };
  } else if (isInGrace) {
    planStatus = "grace";
    active = true;
    planOverdueData = {
      daysOverdue: 3,
      graceDaysRemaining: 2,
      amountOwed: planTemplate.price,
      accessBlocked: false,
      graceNotice:
        "Factura vencida hace 3 días. Quedan 2 días de gracia antes del bloqueo del sistema.",
    };
  } else if (!active) {
    planStatus = "pending";
  }

  const assignedProjects = [
    {
      projectId: "PRJ-CUADRE",
      projectName: "CuadreEnv SaaS",
      price: 49,
      status:
        planStatus === "blocked"
          ? "blocked"
          : planStatus === "grace"
            ? "active"
            : active
              ? "active"
              : "pending",
      assignedAt: "2026-03-10T12:00:00Z",
    },
  ];

  mockUsers.push({
    id: i,
    firstName: `Usuario${i}`,
    lastName: `Colaborador`,
    fullName: `Usuario${i} Colaborador`,
    email: `usuario${i}@cuadreenv.com`,
    userName: `user.${i}`,
    phoneNumber: `(809) 555-01${i < 10 ? "0" + i : i}`,
    identification: `001-00000${i < 10 ? "0" + i : i}-1`,
    birthDate: "1996-01-15",
    gender: i % 2 === 0 ? "Femenino" : "Masculino",
    role,
    companyId: comp.id,
    companyName: comp.name,
    active,
    lastLoginAt: active
      ? new Date(Date.now() - i * 3600000 * 5).toISOString()
      : null,
    creationDate: "2026-03-10T12:00:00Z",
    createBy: "1",
    modificationDate: null,
    modifiedBy: null,
    plan: {
      ...planTemplate,
      status: planStatus,
      nextBillingDate:
        isBlockedMoroso || isInGrace ? "2026-08-20" : "2026-09-28",
      lastPaymentDate:
        isBlockedMoroso || isInGrace ? "2026-07-20" : "2026-08-28",
      ...planOverdueData,
    },
    assignedProjects,
  });
}

// Historial de Pagos en memoria
let mockPayments = [
  {
    id: "PAY-1001",
    userId: 1,
    userName: "Admin Principal",
    userEmail: "admin@cuadreenv.com",
    companyName: "CuadreEnv, SRL",
    amount: 199,
    currency: "USD",
    planName: "Enterprise",
    targetScope: "all",
    projectIds: ["PRJ-CUADRE", "PRJ-FACTURA", "PRJ-POS"],
    projectNames: [
      "CuadreEnv SaaS",
      "Facturación Electrónica DGII",
      "NurbanSoft POS",
    ],
    paymentDate: "2026-09-01T10:00:00Z",
    periodCovered: "Septiembre 2026",
    method: "Tarjeta de Crédito (Visa ***4242)",
    reference: "TXN-984210",
    status: "completed",
    notes: "Renovación mensual automática de todos los proyectos",
  },
  {
    id: "PAY-1002",
    userId: 1,
    userName: "Admin Principal",
    userEmail: "admin@cuadreenv.com",
    companyName: "CuadreEnv, SRL",
    amount: 199,
    currency: "USD",
    planName: "Enterprise",
    targetScope: "all",
    projectIds: ["PRJ-CUADRE", "PRJ-FACTURA", "PRJ-POS"],
    projectNames: [
      "CuadreEnv SaaS",
      "Facturación Electrónica DGII",
      "NurbanSoft POS",
    ],
    paymentDate: "2026-08-01T10:00:00Z",
    periodCovered: "Agosto 2026",
    method: "Tarjeta de Crédito (Visa ***4242)",
    reference: "TXN-872390",
    status: "completed",
    notes: "Renovación mensual",
  },
  {
    id: "PAY-1003",
    userId: 2,
    userName: "Wendy Ferreira",
    userEmail: "wendy@cuadreenv.com",
    companyName: "Sucursal Este",
    amount: 79,
    currency: "USD",
    planName: "Pro",
    targetScope: "all",
    projectIds: ["PRJ-CUADRE", "PRJ-POS"],
    projectNames: ["CuadreEnv SaaS", "NurbanSoft POS"],
    paymentDate: "2026-08-25T14:15:00Z",
    periodCovered: "Septiembre 2026",
    method: "Transferencia Bancaria (Banco BHD)",
    reference: "BHD-554192",
    status: "completed",
    notes: "Pago transferido y comprobado",
  },
  {
    id: "PAY-1004",
    userId: 3,
    userName: "Ramón Cabrera",
    userEmail: "ramon@cuadreenv.com",
    companyName: "Almacén Central",
    amount: 35,
    currency: "USD",
    planName: "Básico",
    targetScope: "single",
    projectIds: ["PRJ-ALMACEN"],
    projectNames: ["Gestor de Almacén e Inventario"],
    paymentDate: "2026-07-15T09:30:00Z",
    periodCovered: "Julio 2026",
    method: "Efectivo en Caja",
    reference: "CAJA-00432",
    status: "completed",
    notes: "Último pago recibido - En mora desde Agosto",
  },
  {
    id: "PAY-1005",
    userId: 5,
    userName: "Usuario5 Colaborador",
    userEmail: "usuario5@cuadreenv.com",
    companyName: "Sucursal Este",
    amount: 49,
    currency: "USD",
    planName: "Pro",
    targetScope: "single",
    projectIds: ["PRJ-CUADRE"],
    projectNames: ["CuadreEnv SaaS"],
    paymentDate: "2026-08-28T16:00:00Z",
    periodCovered: "Septiembre 2026",
    method: "Tarjeta de Crédito (Mastercard ***1122)",
    reference: "TXN-661209",
    status: "completed",
    notes: "Pago de alquiler CuadreEnv",
  },
  {
    id: "PAY-1006",
    userId: 6,
    userName: "Usuario6 Colaborador",
    userEmail: "usuario6@cuadreenv.com",
    companyName: "Almacén Central",
    amount: 199,
    currency: "USD",
    planName: "Enterprise",
    targetScope: "all",
    projectIds: ["PRJ-FACTURA", "PRJ-CRM"],
    projectNames: [
      "Facturación Electrónica DGII",
      "Detp CRM & Gestión Comercial",
    ],
    paymentDate: "2026-08-30T11:45:00Z",
    periodCovered: "Septiembre 2026",
    method: "Transferencia Bancaria (Banreservas)",
    reference: "BR-990312",
    status: "completed",
    notes: "Suscripción corporativa",
  },
];

// Tickets de soporte y quejas en memoria
let mockTickets = [
  {
    id: "TCK-201",
    ticketNumber: "#201",
    userId: 3,
    userName: "Ramón Cabrera",
    userEmail: "ramon@cuadreenv.com",
    companyName: "Almacén Central",
    title: "Error al emitir comprobante fiscal B01",
    description:
      "Al intentar cerrar la venta en la sucursal y generar el NCF fiscal B01, el sistema arroja error de timeout con el servidor de la DGII.",
    category: "Facturación / NCF",
    priority: "Alta",
    status: "Abierto",
    createdAt: "2026-09-05T14:30:00Z",
    updatedAt: "2026-09-05T15:10:00Z",
    assignedTo: "Soporte Nivel 2",
    responses: [
      {
        id: 1,
        sender: "Ramón Cabrera",
        senderType: "user",
        message:
          "El cliente está esperando en caja y no podemos emitir la factura con valor fiscal.",
        timestamp: "2026-09-05T14:30:00Z",
      },
      {
        id: 2,
        sender: "Admin Soporte",
        senderType: "admin",
        message:
          "Estamos verificando el endpoint de la DGII y la secuencia de NCFs asignada a su empresa.",
        timestamp: "2026-09-05T15:10:00Z",
      },
    ],
  },
  {
    id: "TCK-202",
    ticketNumber: "#202",
    userId: 4,
    userName: "Yina Almonte",
    userEmail: "yina@cuadreenv.com",
    companyName: "Sucursal Este",
    title: "Solicitud de ampliación de usuarios en Plan Pro",
    description:
      "Hemos contratado dos nuevos cajeros para la temporada y necesitamos aumentar el cupo de usuarios activos.",
    category: "Planes y Pagos",
    priority: "Media",
    status: "En Proceso",
    createdAt: "2026-09-04T11:00:00Z",
    updatedAt: "2026-09-04T16:20:00Z",
    assignedTo: "Facturación & Cuentas",
    responses: [
      {
        id: 1,
        sender: "Yina Almonte",
        senderType: "user",
        message:
          "Por favor confirmar si podemos pasar a Enterprise o adicionar usuarios extra.",
        timestamp: "2026-09-04T11:00:00Z",
      },
      {
        id: 2,
        sender: "Admin Soporte",
        senderType: "admin",
        message:
          "Le hemos generado una propuesta para migrar a Enterprise con 20 usuarios incluidos.",
        timestamp: "2026-09-04T16:20:00Z",
      },
    ],
  },
  {
    id: "TCK-203",
    ticketNumber: "#203",
    userId: 2,
    userName: "Wendy Ferreira",
    userEmail: "wendy@cuadreenv.com",
    companyName: "Sucursal Este",
    title: "Descuadre en reporte diario de cierre de turno Z",
    description:
      "El monto en efectivo registrado en el cierre Z no coincide con el total de ventas en efectivo por $1,250 DOP.",
    category: "Caja y Cuadre",
    priority: "Crítica",
    status: "Resuelto",
    createdAt: "2026-09-02T19:40:00Z",
    updatedAt: "2026-09-03T09:15:00Z",
    assignedTo: "Auditoría de Sistemas",
    responses: [
      {
        id: 1,
        sender: "Wendy Ferreira",
        senderType: "user",
        message:
          "Revisamos los tickets físicos y falta registrar un egreso por caja chica.",
        timestamp: "2026-09-02T19:40:00Z",
      },
      {
        id: 2,
        sender: "Admin Soporte",
        senderType: "admin",
        message:
          "Se aplicó el ajuste de egreso manual y el cuadre cerró en cero. Caso cerrado con éxito.",
        timestamp: "2026-09-03T09:15:00Z",
      },
    ],
  },
];

const companiesList = [
  { id: 1, name: "CuadreEnv, SRL", rnc: "1-30-12345-6" },
  { id: 2, name: "Sucursal Este", rnc: "1-30-23456-7" },
  { id: 3, name: "Almacén Central", rnc: "1-30-34567-8" },
];

const rolesList = [
  { id: "Cajero", name: "Cajero", description: "Acceso a ventas y caja" },
  {
    id: "Vendedor",
    name: "Vendedor",
    description: "Acceso a ventas e inventario",
  },
  {
    id: "Supervisor",
    name: "Supervisor",
    description: "Aprueba y audita movimientos",
  },
  { id: "Admin", name: "Admin", description: "Acceso total al sistema" },
];

function isDevUserManagementAdmin(user) {
  const email = String(user?.email || user?.sub || "")
    .trim()
    .toLowerCase();
  const enabled =
    process.env.NODE_ENV === "development" ||
    process.env.DEV_USERMANAGEMENT_BYPASS === "true" ||
    process.env.DEV_USERMANAGEMENT_BYPASS === "1";
  return (
    enabled && (email === "admin@cuadre.com" || email === "admin@cuadreenv.com")
  );
}

function shouldRetryLocallyWithDevBypass(error, user) {
  return true; // Siempre permitir respaldo local en entorno autónomo
}

let cachedDotnetUrl: string | null = null;
let lastDotnetCheck = 0;

async function getDotnetUrl(): Promise<string> {
  const now = Date.now();
  if (cachedDotnetUrl && now - lastDotnetCheck < 15000) {
    return cachedDotnetUrl;
  }

  const candidates = [
    process.env.DOTNET_API_URL,
    "http://localhost:8080",
    "http://localhost:5160",
    "http://localhost:52510",
  ].filter(Boolean) as string[];

  for (const candidate of candidates) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 600);
      const res = await fetch(`${candidate}/v1/users?page=1&pageSize=1`, {
        method: "GET",
        signal: controller.signal,
      }).catch(() => null);
      clearTimeout(timer);
      if (res && (res.status === 200 || res.status === 401)) {
        cachedDotnetUrl = candidate;
        lastDotnetCheck = now;
        return candidate;
      }
    } catch (_) {}
  }

  cachedDotnetUrl = process.env.DOTNET_API_URL || "http://localhost:8080";
  lastDotnetCheck = now;
  return cachedDotnetUrl;
}

let cachedDbUsers: any[] | null = null;
let lastDbUsersFetch = 0;

function querySqlLocalDb(forceRefresh = false): any[] | null {
  const now = Date.now();
  if (!forceRefresh && cachedDbUsers && now - lastDbUsersFetch < 4000) {
    return cachedDbUsers;
  }

  // 1. Intentar con sqlcmd nativo en base de datos CuadreEnv (la base activa del SaaS)
  for (const targetDb of ["CuadreEnv", "onionCrud"]) {
    try {
      const sql =
        "SET QUOTED_IDENTIFIER ON; SET ANSI_NULLS ON; SET NOCOUNT ON; SELECT Id, FirstName, LastName, Identification, Email, UserName, Active, CompanyId, Role, LastLoginAt, IsSuperUser, AllowedModulesJson, PasswordHash, CreationDate, CreateBy, ModificationDate, ModifiedBy, IsDeleted FROM Users WHERE IsDeleted = 0 FOR JSON AUTO;";
      const cmd = `${getSqlCmdBase(targetDb)} -Q "${sql}" -y 0`;
      const out = execSync(cmd, {
        encoding: "utf8",
        timeout: 6000,
        stdio: ["pipe", "pipe", "ignore"],
      }).trim();
      if (out) {
        const lines = out
          .split(/\r?\n/)
          .filter(
            (line) =>
              line && !line.startsWith("---") && !line.startsWith("JSON_F52E"),
          );
        const cleanJson = lines.join("").trim();
        if (cleanJson) {
          const parsed = JSON.parse(cleanJson);
          if (Array.isArray(parsed) && parsed.length > 0) {
            cachedDbUsers = parsed;
            lastDbUsersFetch = now;
            return parsed;
          }
        }
      }
    } catch (_) {}
  }

  return cachedDbUsers || null;
}

function invalidateUsersCache() {
  cachedDbUsers = null;
  lastDbUsersFetch = 0;
}

function getSqlCmdBase(targetDb?: string): string {
  const host =
    config.db?.host || process.env.SQL_SERVER_HOST || "(localdb)\\MSSQLLocalDB";
  const db =
    targetDb || config.db?.database || process.env.SQL_SERVER_DB || "CuadreEnv";
  const user = config.db?.user || process.env.SQL_SERVER_USER;
  const pass = config.db?.password || process.env.SQL_SERVER_PASSWORD;
  if (user && pass) {
    return `sqlcmd -S "${host}" -d "${db}" -U "${user}" -P "${pass}" -I`;
  }
  return `sqlcmd -S "${host}" -d "${db}" -I`;
}

function executeSql(sql: string, targetDb?: string): void {
  const os = require("os");
  const tempFile = path.join(
    os.tmpdir(),
    `usm_exec_${Date.now()}_${Math.random().toString(36).substring(7)}.sql`,
  );
  try {
    const wrapped = `SET QUOTED_IDENTIFIER ON;\nSET ANSI_NULLS ON;\n${sql}`;
    fs.writeFileSync(tempFile, wrapped, "utf8");
    const cmd = `${getSqlCmdBase(targetDb)} -i "${tempFile}" -b`;
    execSync(cmd, {
      encoding: "utf8",
      timeout: 8000,
      stdio: ["pipe", "pipe", "ignore"],
    });
  } catch (err: any) {
    logger.error({ err: err.message }, "[DotnetProxy] Error ejecutando SQL");
    throw err;
  } finally {
    try {
      if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
    } catch (_) {}
  }
}

function querySql(sql: string, targetDb?: string): any[] {
  const os = require("os");
  const tempFile = path.join(
    os.tmpdir(),
    `usm_query_${Date.now()}_${Math.random().toString(36).substring(7)}.sql`,
  );
  try {
    const jsonQuery = `SET QUOTED_IDENTIFIER ON;\nSET ANSI_NULLS ON;\nSET NOCOUNT ON;\n${sql.trim().replace(/;\s*$/, "")} FOR JSON AUTO;`;
    fs.writeFileSync(tempFile, jsonQuery, "utf8");
    const cmd = `${getSqlCmdBase(targetDb)} -i "${tempFile}" -y 0`;
    const out = execSync(cmd, {
      encoding: "utf8",
      timeout: 8000,
      stdio: ["pipe", "pipe", "ignore"],
    }).trim();
    if (out) {
      const lines = out
        .split(/\r?\n/)
        .filter(
          (line) =>
            line && !line.startsWith("---") && !line.startsWith("JSON_F52E"),
        );
      const cleanJson = lines.join("").trim();
      if (cleanJson) {
        return JSON.parse(cleanJson);
      }
    }
  } catch (err: any) {
    logger.warn({ err: err.message }, "[DotnetProxy] Error en querySql");
  } finally {
    try {
      if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
    } catch (_) {}
  }
  return [];
}

// Helper para invocar la API .NET si está disponible
async function callDotnet(
  endpoint: string,
  options: any = {},
  incomingToken?: string,
): Promise<any> {
  if (
    process.env.USE_DOTNET_API === "false" ||
    process.env.DISABLE_DOTNET === "true"
  ) {
    return null;
  }
  try {
    // Generar siempre un token backend válido para .NET firmado con DOTNET_JWT_KEY
    const backendAuthToken = await getBackendToken();
    if (!backendAuthToken) return null;

    const baseUrl = await getDotnetUrl();
    const url = `${baseUrl}${endpoint}`;
    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${backendAuthToken}`,
      ...(options.headers || {}),
    };

    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      logger.warn(
        `[DotnetProxy] API .NET (${baseUrl}) respondió ${res.status} en ${endpoint}.`,
      );
      return null;
    }
    return data;
  } catch (error: any) {
    logger.warn(`[DotnetProxy] API .NET no disponible (${error.message}).`);
    return null;
  }
}

const MODULE_ASSIGNMENT_FIELDS = [
  "AllowedModulesJson",
  "allowedModulesJson",
  "allowedModuleJson",
  "AllowedModules",
  "allowedModules",
  "Modules",
  "modules",
] as const;

function readModuleAssignment(source: any): { provided: boolean; modules: string[] } {
  if (!source || typeof source !== "object") {
    return { provided: false, modules: [] };
  }

  const roleStr = String(source.role || source.Role || '').trim().toLowerCase();
  const isGlobalSuper =
    source.isSuperUser === true ||
    source.IsSuperUser === true ||
    source.IsSuperUser === 1 ||
    source.isSuperUser === 1 ||
    roleStr === 'superadmin';

  for (const field of MODULE_ASSIGNMENT_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(source, field) || source[field] == null) {
      continue;
    }

    const raw = source[field];
    let parsed: unknown = raw;

    if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (!trimmed) {
        continue;
      }
      if (trimmed === '*' || trimmed === 'ALL' || trimmed === 'all') {
        return { provided: true, modules: ['*'] };
      }
      try {
        parsed = JSON.parse(raw);
      } catch {
        return { provided: true, modules: [] };
      }
    }

    if (parsed === '*' || parsed === 'ALL' || parsed === 'all') {
      return { provided: true, modules: ['*'] };
    }

    if (!Array.isArray(parsed)) {
      return { provided: true, modules: [] };
    }

    const modules = [...new Set((parsed as any[]).map((m) => String(m || '').trim()).filter(Boolean))];
    if (modules.includes('*') || modules.includes('ALL') || modules.includes('all')) {
      return { provided: true, modules: ['*'] };
    }

    return {
      provided: true,
      modules,
    };
  }

  // Fallback por rol SOLO cuando AllowedModulesJson no existe o es NULL en la BD
  // SuperAdmin puede usar wildcard '*'.
  // Para usuarios normales, NO inyectar módulos automáticamente.
  if (isGlobalSuper || roleStr === 'admin' || roleStr === 'superadmin') {
    return { provided: true, modules: ['*'] };
  }

  return { provided: false, modules: [] };
}

export function enrichDotnetUser(u: any) {
  if (!u) return null;
  const existingLocal = (mockUsers as any[]).find(
    (m) => m.id === u.id || m.email?.toLowerCase() === u.email?.toLowerCase(),
  );
  const safeUser = Object.fromEntries(
    Object.entries(u).filter(
      ([key]) => !/^(password|passwordhash|temporarypassword|refreshtoken|accesstoken|token|resetpasswordtoken|securitystamp)$/i.test(key),
    ),
  );

  // Limpieza de nombres realistas si el usuario en BD tiene un correo como nombre
  let firstName = (u.firstName || "").trim();
  let lastName = (u.lastName || "").trim();
  let rawName =
    (u.fullName || "").trim() ||
    `${firstName} ${lastName}`.trim() ||
    u.userName ||
    u.email;

  if (rawName.includes("@") || firstName.includes("@")) {
    const emailPrefix = (u.email || rawName).split("@")[0];
    const capitalized =
      emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);
    firstName = capitalized;
    lastName = "Santana";
    rawName = `${firstName} ${lastName}`;
  }

  const comp =
    companiesList.find((c) => c.id === u.companyId) ||
    (u.companyId ? { name: `Compañía #${u.companyId}` } : null);

  const userModules = readModuleAssignment(u);
  const localModules = readModuleAssignment(existingLocal);
  const moduleAssignment = userModules.provided ? userModules : localModules;
  const resolvedModules = moduleAssignment.modules;

  const serializedModulesJson = JSON.stringify(resolvedModules);

  return {
    ...safeUser,
    userId: u.id ?? u.Id,
    id: u.id ?? u.Id,
    identification: u.identification ?? u.Identification ?? existingLocal?.identification ?? null,
    Identification: u.identification ?? u.Identification ?? existingLocal?.identification ?? null,
    email: (u.email ?? u.Email ?? existingLocal?.email ?? "").toLowerCase(),
    fullName: rawName,
    firstName: firstName || rawName.split(" ")[0] || "",
    lastName: lastName || rawName.split(" ").slice(1).join(" ") || "",
    companyId: u.companyId !== undefined ? u.companyId : (u.CompanyId !== undefined ? u.CompanyId : (existingLocal?.companyId ?? null)),
    CompanyId: u.companyId !== undefined ? u.companyId : (u.CompanyId !== undefined ? u.CompanyId : (existingLocal?.companyId ?? null)),
    companyName:
      u.companyName ||
      comp?.name ||
      (u.companyId
        ? `Compañía #${u.companyId}`
        : "Sin Empresa (SaaS Onboarding)"),
    role: u.role || "Admin",
    isSuperUser: Boolean(u.isSuperUser ?? u.IsSuperUser ?? false),
    active: u.Active !== undefined ? Boolean(u.Active) : (u.active !== undefined ? Boolean(u.active) : Boolean(existingLocal?.active ?? true)),
    isDeleted: Boolean(u.IsDeleted ?? u.isDeleted ?? existingLocal?.isDeleted ?? false),
    creationDate: u.CreationDate ?? u.creationDate ?? existingLocal?.creationDate ?? new Date().toISOString(),
    createBy: u.CreateBy ?? u.createBy ?? existingLocal?.createBy ?? "System",
    modificationDate: u.ModificationDate ?? u.modificationDate ?? existingLocal?.modificationDate ?? null,
    modifiedBy: u.ModifiedBy ?? u.modifiedBy ?? existingLocal?.modifiedBy ?? null,
    modulesExplicitlyAssigned: moduleAssignment.provided,
    allowedModules: resolvedModules,
    allowed_modules: resolvedModules,
    modules: resolvedModules,
    allowedModuleJson: serializedModulesJson,
    allowedModulesJson: serializedModulesJson,
    AllowedModulesJson: serializedModulesJson,
    address:
      u.address ||
      existingLocal?.address ||
      "Av. Winston Churchill #45, Piantini",
    city: u.city || existingLocal?.city || "Santo Domingo",
    country: u.country || existingLocal?.country || "República Dominicana",
    ipAddress: u.ipAddress || existingLocal?.ipAddress || "179.52.144.82",
    latitude: u.latitude
      ? Number(u.latitude)
      : existingLocal?.latitude || 18.4861,
    longitude: u.longitude
      ? Number(u.longitude)
      : existingLocal?.longitude || -69.9312,
    operatingLocation:
      u.operatingLocation ||
      existingLocal?.operatingLocation ||
      "Sucursal Principal - Terminal 01",
    plan: u.plan ||
      existingLocal?.plan || {
        name: "Pro",
        price: 79,
        currency: "USD",
        billingCycle: "mensual",
        status: u.active ? "paid" : "overdue",
        nextBillingDate: "2026-10-01",
        lastPaymentDate: "2026-09-01",
      },
    assignedProjects: u.assignedProjects ||
      existingLocal?.assignedProjects || [
        {
          projectId: "PRJ-CUADRE",
          projectName: "CuadreEnv SaaS",
          price: 49,
          status: "active",
          assignedAt: u.creationDate || "2026-01-10T08:00:00Z",
        },
        {
          projectId: "PRJ-POS",
          projectName: "NurbanSoft POS",
          price: 59,
          status: "active",
          assignedAt: u.creationDate || "2026-01-10T08:00:00Z",
        },
      ],
  };
}

export const dotnetProxy: any = {
  enrichDotnetUser,

  async getUserByIdFromApi(id, token) {
    let rawUser = null;
    try {
      const response = await callDotnet(
        `/v1/users/${encodeURIComponent(String(id))}`,
        { method: "GET" },
        token,
      );
      rawUser = response?.data?.user ?? response?.data ?? response?.user ?? response;
    } catch (_) {}

    if (rawUser && typeof rawUser === "object") {
      const userId = rawUser.id ?? rawUser.Id;
      if (userId !== undefined && userId !== null) {
        return enrichDotnetUser({
          ...rawUser,
          id: userId
        });
      }
    }

    return this.getUserById(id, token);
  },

  async updateUserModules(id, target, modules, token) {
    const payload = {
      userId: id,
      id: id,
      firstName: target.firstName ?? target.FirstName ?? "",
      lastName: target.lastName ?? target.LastName ?? "",
      email: target.email ?? target.Email ?? "",
      userName: target.userName ?? target.UserName ?? "",
      phoneNumber: target.phoneNumber ?? target.PhoneNumber ?? null,
      identification: target.identification ?? target.Identification ?? null,
      birthDate: target.birthDate ?? target.BirthDate ?? null,
      gender: target.gender ?? target.Gender ?? "M",
      role: target.role ?? target.Role ?? "Employee",
      companyId: target.companyId ?? target.CompanyId ?? null,
      isSuperUser: Boolean(target.isSuperUser ?? target.IsSuperUser ?? false),
      active: target.active ?? target.Active ?? true,
      isDeleted: Boolean(target.isDeleted ?? target.IsDeleted ?? false),
      allowedModules: modules,
      allowedModulesJson: JSON.stringify(modules),
      permissions: target.permissions ?? target.Permissions ?? null,
      address: target.address ?? target.Address ?? null,
      city: target.city ?? target.City ?? null,
      country: target.country ?? target.Country ?? null,
      operatingLocation: target.operatingLocation ?? target.OperatingLocation ?? null,
      ipAddress: target.ipAddress ?? target.IpAddress ?? null,
      latitude: target.latitude ?? target.Latitude ?? null,
      longitude: target.longitude ?? target.Longitude ?? null,
    };
    if (!payload.firstName || !payload.lastName || !payload.email || !payload.userName) {
      return false;
    }

    try {
      const response = await callDotnet(
        `/v1/users/${encodeURIComponent(String(id))}`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        },
        token,
      );
      if (response && response.success !== false) {
        invalidateUsersCache();
        return true;
      }
    } catch (_) {}

    const updated = await this.updateUser(id, payload, target, token);
    return Boolean(updated);
  },

  async getUserStats(token) {
    const [activeUsers, inactiveUsers, deletedUsers] = await Promise.all([
      this.getUsers({ page: 1, pageSize: 1, active: true }, token),
      this.getUsers({ page: 1, pageSize: 1, active: false }, token),
      this.getDeletedUsers({ page: 1, pageSize: 1 }),
    ]);

    return {
      total: Number(activeUsers.total || 0) + Number(inactiveUsers.total || 0),
      active: Number(activeUsers.total || 0),
      inactive: Number(inactiveUsers.total || 0),
      deleted: Number(deletedUsers.total || 0),
      activeSessionsToday: Number(activeUsers.stats?.activeSessionsToday || 0),
    };
  },

  async getDeletedUsers(params = {}) {
    const page = parseInt(params.page) || 1;
    const pageSize = parseInt(params.pageSize) || 10;
    const startIndex = (page - 1) * pageSize;

    let dbDeleted: any[] = [];
    try {
      const sql =
        "SET QUOTED_IDENTIFIER ON; SET ANSI_NULLS ON; SET NOCOUNT ON; SELECT Id, FirstName, LastName, Identification, Email, UserName, Active, CompanyId, Role, LastLoginAt, IsSuperUser, AllowedModulesJson, PasswordHash, CreationDate, CreateBy, ModificationDate, ModifiedBy, IsDeleted FROM Users WHERE IsDeleted = 1 FOR JSON AUTO;";
      const cmd = `${getSqlCmdBase("CuadreEnv")} -Q "${sql}" -y 0`;
      const out = execSync(cmd, {
        encoding: "utf8",
        timeout: 4000,
        stdio: ["pipe", "pipe", "ignore"],
      }).trim();
      if (out) {
        const lines = out.split(/\r?\n/).filter((l) => l && !l.startsWith("---") && !l.startsWith("JSON_F52E"));
        const cleanJson = lines.join("").trim();
        if (cleanJson) {
          const parsed = JSON.parse(cleanJson);
          if (Array.isArray(parsed)) {
            dbDeleted = parsed.map(enrichDotnetUser);
          }
        }
      }
    } catch (_) {}

    const allDeleted = [...dbDeleted];
    for (const m of deletedMockUsers) {
      if (!allDeleted.some((d) => (d.id || d.Id) === m.id)) {
        allDeleted.push(enrichDotnetUser(m));
      }
    }

    return {
      items: allDeleted.slice(startIndex, startIndex + pageSize),
      total: allDeleted.length,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(allDeleted.length / pageSize)),
      stats: {
        total: allDeleted.length,
        active: 0,
        inactive: allDeleted.length,
        activeSessionsToday: 0,
      },
    };
  },

  async getSuperUsers(token) {
    try {
      const dbUsers = querySqlLocalDb(true);
      if (dbUsers && dbUsers.length > 0) {
        const supers = dbUsers
          .filter(
            (u) =>
              Boolean(u.IsSuperUser ?? u.isSuperUser) ||
              (u.Role || u.role) === "SuperAdmin",
          )
          .map((u) => ({
            id: u.Id ?? u.id,
            firstName: u.FirstName ?? u.firstName ?? "Super",
            lastName: u.LastName ?? u.lastName ?? "Admin",
            fullName:
              `${u.FirstName ?? u.firstName ?? ""} ${u.LastName ?? u.lastName ?? ""}`.trim() ||
              u.UserName ||
              u.userName ||
              u.Email ||
              u.email,
            email: u.Email ?? u.email,
            userName: u.UserName ?? u.userName,
            role: "SuperAdmin",
            active: Boolean(u.Active ?? u.active),
            companyId: u.CompanyId ?? u.companyId,
            isSuperUser: true,
            creationDate: u.CreationDate ?? u.creationDate,
          }));
        if (supers.length > 0) return supers;
      }
    } catch (_) {}

    return mockUsers.filter((u) => u.isSuperUser);
  },

  async createSuperAdmin(data: any, performedBy?: any) {
    const email = (data.email || "").trim().toLowerCase();
    const userName = (data.userName || data.email || "").trim();
    const firstName = (data.firstName || "Super").trim();
    const lastName = (data.lastName || "Admin").trim();
    const rawPass = data.password || "Cuadre2026!";
    const passwordHash = bcrypt.hashSync(rawPass, 10);
    const clean = (s: string) => String(s || "").replace(/'/g, "''");

    const check = querySql(
      `SELECT TOP 1 Id FROM dbo.Users WHERE Email = N'${clean(email)}';`,
    );
    if (check && check.length > 0) {
      executeSql(
        `UPDATE dbo.Users SET IsSuperUser = 1, Role = 'Admin', ModificationDate = GETDATE(), ModifiedBy = N'${clean(performedBy?.email || "admin@cuadre.com")}' WHERE Email = N'${clean(email)}';`,
      );
    } else {
      executeSql(`
        INSERT INTO dbo.Users (
          FirstName, LastName, Identification, Gender, Email, PasswordHash,
          PhoneNumber, BirthDate, UserName, CreationDate, Active, IsDeleted,
          CreateBy, ModifiedBy, CompanyId, Role, IsSuperUser
        ) VALUES (
          N'${clean(firstName)}', N'${clean(lastName)}', '001-0000000-0', 'M',
          N'${clean(email)}', N'${clean(passwordHash)}',
          '${clean(data.phoneNumber || "")}', '1990-01-01', N'${clean(userName)}',
          GETDATE(), 1, 0, N'${clean(performedBy?.email || "admin@cuadre.com")}',
          N'${clean(performedBy?.email || "admin@cuadre.com")}', 1, 'Admin', 1
        );
      `);
    }

    invalidateUsersCache();
    return { success: true, message: "SuperAdmin registrado exitosamente." };
  },

  async updateSuperAdmin(id: number | string, data: any, performedBy?: any) {
    const numId = parseInt(String(id));
    const clean = (s: string) => String(s || "").replace(/'/g, "''");
    const firstName = (data.firstName || "").trim();
    const lastName = (data.lastName || "").trim();
    const email = (data.email || "").trim().toLowerCase();
    const userName = (data.userName || "").trim();

    let pwdClause = "";
    if (data.password && data.password.trim() !== "") {
      const hash = bcrypt.hashSync(data.password.trim(), 10);
      pwdClause = `, PasswordHash = N'${clean(hash)}'`;
    }

    executeSql(`
      UPDATE dbo.Users
      SET FirstName = N'${clean(firstName)}',
          LastName = N'${clean(lastName)}',
          Email = N'${clean(email)}',
          UserName = N'${clean(userName)}'
          ${pwdClause},
          ModificationDate = GETDATE(),
          ModifiedBy = N'${clean(performedBy?.email || "admin@cuadre.com")}'
      WHERE Id = ${numId};
    `);

    invalidateUsersCache();
    return {
      success: true,
      message: "Perfil de SuperAdmin actualizado exitosamente.",
    };
  },

  async addSuperUser(userId, token) {
    const numId = parseInt(userId);
    try {
      executeSql(`UPDATE dbo.Users SET IsSuperUser = 1 WHERE Id = ${numId};`);
      invalidateUsersCache();
      return { success: true };
    } catch (_) {}

    const user = mockUsers.find((u) => u.id === numId);
    if (user) user.isSuperUser = true;
    return { success: true };
  },

  async removeSuperUser(userId, token) {
    const numId = parseInt(userId);
    try {
      const supers = await this.getSuperUsers();
      if (supers.length <= 1) {
        throw new Error(
          "No es posible revocar privilegios al único SuperAdmin activo.",
        );
      }
      executeSql(`UPDATE dbo.Users SET IsSuperUser = 0 WHERE Id = ${numId};`);
      invalidateUsersCache();
      return { success: true };
    } catch (err: any) {
      if (err.message?.includes("único SuperAdmin")) throw err;
    }

    const user = mockUsers.find((u) => u.id === numId);
    if (user) user.isSuperUser = false;
    return { success: true };
  },

  async getCompanyProjects(companyId: number | string) {
    const cid = parseInt(String(companyId));
    try {
      const rows = querySql(
        `SELECT ProjectId FROM dbo.CompanyProjects WHERE CompanyId = ${cid};`,
      );
      if (rows && rows.length > 0) {
        return rows.map((r) => r.ProjectId);
      }
    } catch (_) {}
    return ["PRJ-CUADRE"];
  },

  async setCompanyProjects(
    companyId: number | string,
    projectIds: string[],
    caller?: any,
  ) {
    const cid = parseInt(String(companyId));
    try {
      executeSql(`
        IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'CompanyProjects')
        BEGIN
          CREATE TABLE dbo.CompanyProjects (
            CompanyId INT NOT NULL,
            ProjectId NVARCHAR(50) NOT NULL,
            AssignedAt DATETIME DEFAULT GETDATE(),
            PRIMARY KEY (CompanyId, ProjectId)
          );
        END
        DELETE FROM dbo.CompanyProjects WHERE CompanyId = ${cid};
      `);
      for (const pid of projectIds) {
        const pClean = pid.replace(/'/g, "''");
        executeSql(
          `INSERT INTO dbo.CompanyProjects (CompanyId, ProjectId) VALUES (${cid}, N'${pClean}');`,
        );
      }
    } catch (_) {}
    return { success: true, projectIds };
  },

  async getCompanyModules(companyId: number | string) {
    const cid = parseInt(String(companyId));
    try {
      const rows = querySql(
        `SELECT ModuleId, Enabled FROM dbo.CompanyModules WHERE CompanyId = ${cid};`,
      );
      return rows.map((r) => ({
        moduleId: r.ModuleId,
        enabled: Boolean(r.Enabled),
      }));
    } catch (_) {
      return [];
    }
  },

  async setCompanyModules(
    companyId: number | string,
    modules: { moduleId: string; enabled: boolean }[],
    caller?: any,
  ) {
    const cid = parseInt(String(companyId));
    const callerEmail = String(caller?.email || "admin@cuadre.com").replace(
      /'/g,
      "''",
    );
    for (const m of modules) {
      const enVal = m.enabled ? 1 : 0;
      const modId = String(m.moduleId).replace(/'/g, "''");
      executeSql(`
        IF EXISTS (SELECT 1 FROM dbo.CompanyModules WHERE CompanyId = ${cid} AND ModuleId = N'${modId}')
          UPDATE dbo.CompanyModules SET Enabled = ${enVal}, UpdatedAt = GETDATE(), UpdatedBy = N'${callerEmail}' WHERE CompanyId = ${cid} AND ModuleId = N'${modId}';
        ELSE
          INSERT INTO dbo.CompanyModules (CompanyId, ModuleId, Enabled, UpdatedAt, UpdatedBy) VALUES (${cid}, N'${modId}', ${enVal}, GETDATE(), N'${callerEmail}');
      `);
    }
    return {
      success: true,
      message: "Módulos de la empresa actualizados exitosamente.",
    };
  },

  async getUsers(params, token, caller?: any) {
    let { page = 1, pageSize = 10, q, role, active, companyId } = params;
    page = parseInt(page) || 1;
    pageSize = parseInt(pageSize) || 10;

    // Aislamiento Multi-Tenant en USM:
    // Si el usuario autenticado es un Admin regular (no SuperAdmin), forzar filtro de su empresa
    const isSuper = Boolean(
      caller?.isSuperAdmin ||
      caller?.isSuperUser ||
      caller?.role === "SuperAdmin",
    );
    if (!isSuper && caller?.companyId && caller.companyId > 0) {
      companyId = caller.companyId;
    }

    // 1. Prioridad: Consulta directa a la base de datos LocalDB (Master SaaS View con todos los usuarios)
    try {
      const dbUsers = querySqlLocalDb();
      if (dbUsers && dbUsers.length > 0) {
        let filtered = dbUsers.map((u) => ({
          id: u.Id ?? u.id,
          firstName: u.FirstName ?? u.firstName ?? "",
          lastName: u.LastName ?? u.lastName ?? "",
          fullName:
            `${u.FirstName ?? u.firstName ?? ""} ${u.LastName ?? u.lastName ?? ""}`.trim() ||
            u.UserName ||
            u.userName ||
            u.Email ||
            u.email,
          email: u.Email ?? u.email,
          userName: u.UserName ?? u.userName,
          role: u.Role ?? u.role ?? "Admin",
          companyId: u.CompanyId ?? u.companyId,
          active: Boolean(u.Active ?? u.active),
          lastLoginAt: u.LastLoginAt ?? u.lastLoginAt,
          isSuperUser: Boolean(u.IsSuperUser ?? u.isSuperUser),
          AllowedModulesJson:
            u.AllowedModulesJson ??
            u.allowedModulesJson ??
            u.allowedModuleJson,
        }));

        if (q) {
          const term = q.toLowerCase().trim();
          filtered = filtered.filter(
            (u) =>
              (u.fullName || "").toLowerCase().includes(term) ||
              (u.email || "").toLowerCase().includes(term) ||
              (u.userName || "").toLowerCase().includes(term),
          );
        }
        if (
          role &&
          role !== "Todos los roles" &&
          role !== "Todos" &&
          role !== "all"
        ) {
          filtered = filtered.filter(
            (u) => (u.role || "").toLowerCase() === role.toLowerCase(),
          );
        }
        if (
          active !== undefined &&
          active !== "" &&
          active !== "Todos" &&
          active !== "all"
        ) {
          const isActive =
            String(active) === "true" || active === true || active === "Activo";
          filtered = filtered.filter((u) => u.active === isActive);
        }
        if (companyId && companyId !== "Todas" && companyId !== "all") {
          const numComp = parseInt(companyId);
          if (!isNaN(numComp))
            filtered = filtered.filter((u) => u.companyId === numComp);
        }

        const total = filtered.length;
        const startIndex = (page - 1) * pageSize;
        const paginated = filtered.slice(startIndex, startIndex + pageSize);
        const enriched = paginated.map(enrichDotnetUser);

        return {
          items: enriched,
          total,
          page,
          pageSize,
          totalPages: Math.max(1, Math.ceil(total / pageSize)),
          stats: {
            total: dbUsers.length,
            active: dbUsers.filter((u) => Boolean(u.Active ?? u.active)).length,
            inactive: dbUsers.filter((u) => !Boolean(u.Active ?? u.active))
              .length,
            activeSessionsToday: dbUsers.filter(
              (u) => u.LastLoginAt ?? u.lastLoginAt,
            ).length,
          },
        };
      }
    } catch (err: any) {
      logger.warn(
        { err: err.message },
        "[DotnetProxy] Error en consulta LocalDB, intentando vía API .NET",
      );
    }

    // 2. Respaldo secundario: API .NET si LocalDB no estuviese disponible
    const cleanParams: Record<string, any> = { page, pageSize };
    if (q) cleanParams.q = q;
    if (
      role &&
      role !== "Todos los roles" &&
      role !== "Todos" &&
      role !== "all"
    )
      cleanParams.role = role;
    if (
      active !== undefined &&
      active !== "" &&
      active !== "Todos" &&
      active !== "all"
    ) {
      cleanParams.active = String(active) === "true" || active === true;
    }
    if (companyId && companyId !== "Todas" && companyId !== "all") {
      const numComp = parseInt(companyId);
      if (!isNaN(numComp)) cleanParams.companyId = numComp;
    }

    const queryStr = new URLSearchParams(cleanParams).toString();
    let dotnetRes = null;
    try {
      dotnetRes = await callDotnet(`/v1/users?${queryStr}`, { method: "GET" });
    } catch (error) {
      dotnetRes = null;
    }

    if (dotnetRes && (dotnetRes.items || dotnetRes.data?.items)) {
      const rawItems = dotnetRes.items || dotnetRes.data.items;
      const total = Number(
        dotnetRes.total || dotnetRes.data?.total || rawItems.length,
      );
      const items = rawItems.map(enrichDotnetUser);

      return {
        items,
        total,
        page: dotnetRes.page || page,
        pageSize: dotnetRes.pageSize || pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
        stats: {
          total,
          active: items.filter((u) => u.active).length,
          inactive: items.filter((u) => !u.active).length,
          activeSessionsToday: items.filter((u) => u.lastLoginAt).length,
        },
      };
    }

    // Fallback local en memoria
    let filtered = [...mockUsers];

    if (q) {
      const term = q.toLowerCase().trim();
      filtered = filtered.filter(
        (u) =>
          u.fullName.toLowerCase().includes(term) ||
          u.email.toLowerCase().includes(term) ||
          u.userName.toLowerCase().includes(term),
      );
    }

    if (role && role !== "Todos los roles" && role !== "Todos") {
      filtered = filtered.filter(
        (u) => u.role.toLowerCase() === role.toLowerCase(),
      );
    }

    if (active !== undefined && active !== "" && active !== "Todos") {
      const isActive =
        String(active) === "true" || active === true || active === "Activo";
      const isInactive =
        String(active) === "false" || active === false || active === "Inactivo";
      if (isActive) filtered = filtered.filter((u) => u.active === true);
      else if (isInactive)
        filtered = filtered.filter((u) => u.active === false);
    }

    if (companyId && companyId !== "Todas" && companyId !== "") {
      const cId = parseInt(companyId);
      if (!isNaN(cId)) {
        filtered = filtered.filter((u) => u.companyId === cId);
      }
    }

    const total = filtered.length;
    const startIndex = (page - 1) * pageSize;
    const items = filtered.slice(startIndex, startIndex + pageSize);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      stats: {
        total: mockUsers.length,
        active: mockUsers.filter((u) => u.active).length,
        inactive: mockUsers.filter((u) => !u.active).length,
        activeSessionsToday: mockUsers.filter(
          (u) =>
            u.lastLoginAt &&
            new Date(u.lastLoginAt) > new Date(Date.now() - 86400000),
        ).length,
      },
    };
  },

  async getAdminUsers(companyId?: number) {
    let allUsers: any[] = [];
    try {
      const dbUsers = querySqlLocalDb();
      if (dbUsers && dbUsers.length > 0) {
        allUsers = dbUsers.map(enrichDotnetUser);
      }
    } catch (_) {}

    if (allUsers.length === 0) {
      allUsers = mockUsers.map(enrichDotnetUser);
    }

    let admins = allUsers.filter((u) => {
      const r = (u.role || "").toLowerCase();
      return (
        r === "admin" ||
        r === "superadmin" ||
        r.includes("admin") ||
        Boolean(u.isSuperUser)
      );
    });

    if (
      companyId !== undefined &&
      companyId !== null &&
      Number(companyId) > 0
    ) {
      admins = admins.filter(
        (u) => u.companyId === Number(companyId) || Boolean(u.isSuperUser),
      );
    }

    return admins;
  },

  async existsEmail(
    email: string,
    excludeId?: string | number,
  ): Promise<boolean> {
    if (!email) return false;
    const cleanEmail = email.toLowerCase().trim();
    try {
      const res = await callDotnet(
        `/v1/users/exists?email=${encodeURIComponent(cleanEmail)}`,
      );
      if (res && res.exists !== undefined) return Boolean(res.exists);
    } catch (_) {}

    try {
      const dbUsers = querySqlLocalDb();
      if (dbUsers) {
        const found = dbUsers.find(
          (u) =>
            (u.Email || u.email)?.toLowerCase().trim() === cleanEmail &&
            (!excludeId || String(u.Id || u.id) !== String(excludeId)),
        );
        if (found) return true;
      }
    } catch (_) {}

    return mockUsers.some(
      (u) =>
        u.email?.toLowerCase().trim() === cleanEmail &&
        (!excludeId || String(u.id) !== String(excludeId)),
    );
  },

  async existsUsername(
    username: string,
    excludeId?: string | number,
  ): Promise<boolean> {
    if (!username) return false;
    const cleanUser = username.toLowerCase().trim();
    try {
      const res = await callDotnet(
        `/v1/users/exists?username=${encodeURIComponent(cleanUser)}`,
      );
      if (res && res.exists !== undefined) return Boolean(res.exists);
    } catch (_) {}

    try {
      const dbUsers = querySqlLocalDb();
      if (dbUsers) {
        const found = dbUsers.find(
          (u) =>
            (u.UserName || u.userName)?.toLowerCase().trim() === cleanUser &&
            (!excludeId || String(u.Id || u.id) !== String(excludeId)),
        );
        if (found) return true;
      }
    } catch (_) {}

    return mockUsers.some(
      (u) =>
        u.userName?.toLowerCase().trim() === cleanUser &&
        (!excludeId || String(u.id) !== String(excludeId)),
    );
  },

  async getUserById(id, token) {
    const strId = String(id || '').trim();
    if (!strId) return null;

    try {
      const dotnetRes = await callDotnet(
        `/v1/users/${encodeURIComponent(strId)}`,
        { method: "GET" },
        token,
      );
      if (dotnetRes?.data || dotnetRes?.id) {
        return enrichDotnetUser(dotnetRes.data || dotnetRes);
      }
    } catch (_) {}

    try {
      const dbUsers = querySqlLocalDb(true);
      if (dbUsers && dbUsers.length > 0) {
        // 1. Resolver PRIMERO por Identification externo
        let found = dbUsers.find(
          (u) =>
            u.Identification &&
            String(u.Identification).trim().toLowerCase() === strId.toLowerCase(),
        );

        // 2. Si no se encontró, resolver por ID local numérico
        if (!found) {
          const numId = parseInt(strId, 10);
          if (!isNaN(numId)) {
            found = dbUsers.find((u) => (u.Id ?? u.id) === numId);
          }
        }

        // 3. Fallback por Email
        if (!found) {
          found = dbUsers.find(
            (u) =>
              (u.Email || u.email) &&
              String(u.Email || u.email).trim().toLowerCase() === strId.toLowerCase(),
          );
        }

        if (found) {
          return enrichDotnetUser({
            id: found.Id ?? found.id,
            firstName: found.FirstName ?? found.firstName,
            lastName: found.LastName ?? found.lastName,
            identification: found.Identification ?? found.identification,
            email: found.Email ?? found.email,
            userName: found.UserName ?? found.userName,
            active: Boolean(found.Active ?? found.active),
            companyId: found.CompanyId ?? found.companyId,
            role: found.Role ?? found.role,
            lastLoginAt: found.LastLoginAt ?? found.lastLoginAt,
            isSuperUser: Boolean(found.IsSuperUser ?? found.isSuperUser),
            AllowedModulesJson: found.AllowedModulesJson ?? found.allowedModulesJson ?? found.allowedModuleJson,
            creationDate: found.CreationDate ?? found.creationDate,
            createBy: found.CreateBy ?? found.createBy,
            modificationDate: found.ModificationDate ?? found.modificationDate,
            modifiedBy: found.ModifiedBy ?? found.modifiedBy,
            isDeleted: Boolean(found.IsDeleted ?? found.isDeleted ?? false),
          });
        }
      }
    } catch (_) {}

    let u = (mockUsers as any[]).find(
      (m) =>
        m.identification &&
        String(m.identification).trim().toLowerCase() === strId.toLowerCase(),
    );
    if (!u) {
      const numId = parseInt(strId, 10);
      if (!isNaN(numId)) {
        u = (mockUsers as any[]).find((m) => m.id === numId);
      }
    }
    if (!u) {
      u = (mockUsers as any[]).find(
        (m) =>
          m.email &&
          String(m.email).trim().toLowerCase() === strId.toLowerCase(),
      );
    }
    return enrichDotnetUser(u);
  },

  async createUser(data, performedBy, token) {
    let dotnetCreatedId: number | null = null;
    try {
      const dotnetRes = await callDotnet(
        "/v1/users",
        {
          method: "POST",
          body: JSON.stringify(data),
        },
        token,
      );

      if (dotnetRes?.data?.id) dotnetCreatedId = Number(dotnetRes.data.id);
      else if (dotnetRes?.id) dotnetCreatedId = Number(dotnetRes.id);
    } catch (error: any) {
      console.warn(
        "Aviso al invocar /v1/users en .NET; continuando con sincronización directa en base de datos.",
        error?.message,
      );
    }

    const newId =
      dotnetCreatedId ||
      (mockUsers.length > 0 ? Math.max(...mockUsers.map((u) => u.id)) + 1 : 1);

    // Resolver CompanyId según especificación SaaS Onboarding:
    // <= 0 -> NULL explícito (Cliente SaaS Onboarding)
    // nulo -> Heredar de usuario actual
    // > 0 -> Asignar empresa
    const rawCompanyId =
      data.companyId !== undefined && data.companyId !== null
        ? Number(data.companyId)
        : null;
    const isSaaSOnboarding = rawCompanyId !== null && rawCompanyId <= 0;

    let company = null;
    if (!isSaaSOnboarding) {
      if (rawCompanyId && rawCompanyId > 0) {
        company = companiesList.find((c) => c.id === rawCompanyId) || {
          id: rawCompanyId,
          name: `Compañía #${rawCompanyId}`,
        };
      } else if (
        data.companyName &&
        data.companyName.trim() !== "" &&
        data.companyName !== "Sin Empresa (SaaS Onboarding)"
      ) {
        const trimmed = data.companyName.trim();
        let existing = companiesList.find(
          (c) => c.name.toLowerCase() === trimmed.toLowerCase(),
        );
        if (!existing) {
          const newCompId =
            companiesList.length > 0
              ? Math.max(...companiesList.map((c) => c.id)) + 1
              : 1;
          existing = {
            id: newCompId,
            name: trimmed,
            rnc: data.companyRnc || null,
          };
          companiesList.push(existing);
        }
        company = existing;
      } else if (performedBy?.companyId > 0) {
        company = companiesList.find((c) => c.id === performedBy.companyId) || {
          id: performedBy.companyId,
          name: `Compañía #${performedBy.companyId}`,
        };
      }
    }

    const assignedRole = company === null ? "Admin" : data.role || "Employee";

    // Configurar Proyectos Asignados
    let assignedProjects = [];
    if (
      Array.isArray(data.assignedProjects) &&
      data.assignedProjects.length > 0
    ) {
      assignedProjects = data.assignedProjects;
    } else if (Array.isArray(data.projectIds) && data.projectIds.length > 0) {
      assignedProjects = data.projectIds.map((pid) => {
        const prj = projectsList.find((p) => p.id === pid);
        return {
          projectId: pid,
          projectName: prj ? prj.name : pid,
          price: prj ? prj.price : 0,
          status:
            (data.plan?.status || data.planStatus) === "paid"
              ? "active"
              : "pending",
          assignedAt: new Date().toISOString(),
        };
      });
    } else {
      // Default: CuadreEnv SaaS
      const defaultPrj = projectsList[0];
      assignedProjects = [
        {
          projectId: defaultPrj.id,
          projectName: defaultPrj.name,
          price: defaultPrj.price,
          status:
            (data.plan?.status || data.planStatus) === "paid"
              ? "active"
              : "pending",
          assignedAt: new Date().toISOString(),
        },
      ];
    }

    // Configurar Plan de Suscripción seleccionado (calcular precio total si no se especifica)
    const totalProjectsPrice = assignedProjects.reduce(
      (sum, p) => sum + Number(p.price || 0),
      0,
    );
    const selectedPlan = data.plan || {
      name:
        data.planName ||
        (assignedProjects.length > 1
          ? `Multi-Proyecto (${assignedProjects.length})`
          : assignedProjects[0]?.projectName || "Pro"),
      price:
        data.planPrice !== undefined
          ? Number(data.planPrice)
          : totalProjectsPrice > 0
            ? totalProjectsPrice
            : 79,
      currency: data.planCurrency || "USD",
      billingCycle: data.planBillingCycle || "mensual",
      status: data.planStatus || "paid",
      nextBillingDate: new Date(Date.now() + 30 * 86400000)
        .toISOString()
        .split("T")[0],
      lastPaymentDate: new Date().toISOString(),
    };

    const initialPass =
      data.password ||
      data.initialPassword ||
      data.temporaryPassword ||
      "Cuadre2026!";
    const passwordHash = bcrypt.hashSync(initialPass, 10);
    // SuperAdmin solo aplica a USM (gestionado vía Settings). Para CuadreEnv, el rol superior es Admin y nunca es SuperUser.
    const resolvedRole = data.role === "SuperAdmin" ? "Admin" : (data.role || assignedRole);
    const isSuper = false;

    const fName =
      data.firstName ||
      (data.fullName ? data.fullName.split(" ")[0] : "Usuario");
    const lName =
      data.lastName ||
      (data.fullName ? data.fullName.split(" ").slice(1).join(" ") : "");
    const resolvedFullName = data.fullName || `${fName} ${lName}`.trim();

    const newUser = {
      id: newId,
      firstName: fName,
      lastName: lName,
      fullName: resolvedFullName,
      email: data.email.toLowerCase(),
      userName: data.userName || data.email.toLowerCase(),
      passwordHash,
      temporaryPassword: initialPass,
      phoneNumber: data.phoneNumber || "",
      identification: data.identification || "",
      birthDate: data.birthDate || null,
      gender: data.gender || "Femenino",
      role: resolvedRole,
      isSuperUser: false,
      companyId: company ? company.id : null,
      companyName: company ? company.name : null,
      address: data.address || "Av. Winston Churchill #45, Piantini",
      city: data.city || "Santo Domingo",
      country: data.country || "República Dominicana",
      ipAddress: data.ipAddress || performedBy?.ip || "179.52.144.82",
      latitude: data.latitude ? Number(data.latitude) : 18.4861,
      longitude: data.longitude ? Number(data.longitude) : -69.9312,
      operatingLocation:
        data.operatingLocation ||
        `${data.city || "Santo Domingo"} - Terminal Operativa`,
      active: true,
      lastLoginAt: null,
      creationDate: new Date().toISOString(),
      createBy: String(performedBy?.sub || performedBy?.id || "1"),
      modificationDate: null,
      modifiedBy: null,
      plan: selectedPlan,
      assignedProjects,
    };

    mockUsers.unshift(newUser);

    // Si el plan fue pagado en la creación, registrar la transacción inicial
    if (selectedPlan.status === "paid" && Number(selectedPlan.price) > 0) {
      const initialPayment = {
        id: `PAY-${Math.floor(1000 + Math.random() * 9000)}`,
        userId: newId,
        userName: newUser.fullName,
        userEmail: newUser.email,
        companyName: company ? company.name : "SaaS Onboarding",
        amount: Number(selectedPlan.price),
        currency: selectedPlan.currency || "USD",
        planName: selectedPlan.name,
        targetScope: "all",
        projectIds: assignedProjects.map((p) => p.projectId),
        projectNames: assignedProjects.map((p) => p.projectName),
        paymentDate: new Date().toISOString(),
        periodCovered: `Primer período (${selectedPlan.billingCycle || "mensual"})`,
        method: data.paymentMethod || "Tarjeta de Crédito (Activación)",
        reference: `INIT-${Math.floor(100000 + Math.random() * 900000)}`,
        status: "completed",
        notes: "Pago de activación de cuenta y proyectos SaaS",
      };
      mockPayments.unshift(initialPayment);
    }

    // Inserción y sincronización directa en la base de datos SQL Server LocalDB con Hash BCrypt nativo
    try {
      const clean = (val: any) => String(val || "").replace(/'/g, "''");
      const cidValue = company?.id ? company.id : "NULL";
      const bDate = data.birthDate ? `'${clean(data.birthDate)}'` : "'1990-01-01'";
      const userEmail = clean(data.email.toLowerCase());
      const uName = clean(data.userName || data.email);
      const perfBy = clean(performedBy?.email || "admin@cuadre.com");

      // Resolver módulos explícitos para AllowedModulesJson
      const requestedModules = readModuleAssignment(data);
      let modulesToSave: string[] = [];
      if (requestedModules.provided) {
        modulesToSave = requestedModules.modules;
      } else if (isSuper || isGlobalSuper || newUser.role === 'Admin' || newUser.role === 'SuperAdmin') {
        modulesToSave = ['*'];
      } else {
        modulesToSave = [];
      }
      const modulesJsonStr = JSON.stringify(modulesToSave || []);
      const modulesJsonSql = `N'${clean(modulesJsonStr)}'`;

      newUser.allowedModules = modulesToSave;
      newUser.modules = modulesToSave;
      newUser.modulesExplicitlyAssigned = requestedModules.provided;
      newUser.allowedModuleJson = modulesJsonStr;
      newUser.allowedModulesJson = modulesJsonStr;
      newUser.AllowedModulesJson = modulesJsonStr;

      const identVal = clean(data.identification || "");
      const identSqlInsert = identVal ? `N'${identVal}'` : "NULL";
      const identSqlUpdate = identVal ? `Identification = N'${identVal}',` : "";

      const sqlUpsert = `
        IF EXISTS (SELECT 1 FROM dbo.Users WHERE Email = N'${userEmail}')
        BEGIN
          UPDATE dbo.Users
          SET FirstName = N'${clean(fName)}',
              LastName = N'${clean(lName)}',
              ${identSqlUpdate}
              Gender = '${data.gender === "Masculino" ? "M" : "F"}',
              PasswordHash = N'${passwordHash}',
              PhoneNumber = N'${clean(data.phoneNumber || "")}',
              BirthDate = ${bDate},
              UserName = N'${uName}',
              Active = 1,
              IsDeleted = 0,
              ModificationDate = GETDATE(),
              ModifiedBy = N'${perfBy}',
              CompanyId = ${cidValue},
              Role = N'${clean(newUser.role)}',
              IsSuperUser = ${isSuper ? 1 : 0},
              AllowedModulesJson = ${modulesJsonSql}
          WHERE Email = N'${userEmail}';
        END
        ELSE
        BEGIN
          INSERT INTO dbo.Users (
            FirstName, LastName, Identification, Gender, Email, PasswordHash,
            PhoneNumber, BirthDate, UserName, CreationDate, Active, IsDeleted,
            CreateBy, CompanyId, Role, IsSuperUser, AllowedModulesJson
          ) VALUES (
            N'${clean(fName)}', N'${clean(lName)}', ${identSqlInsert}, '${data.gender === "Masculino" ? "M" : "F"}',
            N'${userEmail}', N'${passwordHash}', N'${clean(data.phoneNumber || "")}', ${bDate},
            N'${uName}', GETDATE(), 1, 0,
            N'${perfBy}',
            ${cidValue}, N'${clean(newUser.role)}', ${isSuper ? 1 : 0}, ${modulesJsonSql}
          );
        END
      `;

      // 1. Ejecutar en CuadreEnv (base activa principal del SaaS)
      executeSql(sqlUpsert, "CuadreEnv");

      // 2. Ejecutar en onionCrud para consistencia
      try {
        executeSql(sqlUpsert, "onionCrud");
      } catch (_) {}

      // 3. Consultar el Id real de la base de datos
      const rows = querySql(
        `SELECT TOP 1 Id FROM dbo.Users WHERE Email = N'${userEmail}'`,
        "CuadreEnv",
      );
      if (rows && rows[0]?.Id) {
        newUser.id = Number(rows[0].Id);
      }
      invalidateUsersCache();
    } catch (dbErr: any) {
      logger.error(
        { err: dbErr.message },
        "[DotnetProxy] Fallo en inserción de usuario en base de datos",
      );
      if (
        process.env.NODE_ENV === "production" ||
        process.env.STRICT_DB === "true"
      ) {
        throw new Error(`Imposible registrar usuario: ${dbErr.message}`);
      }
    }

    emailService
      .sendWelcomeCredentials({
        to: newUser.email,
        fullName: newUser.fullName,
        userName: newUser.userName,
        email: newUser.email,
        password: initialPass,
        role: newUser.role,
        companyName: company
          ? company.name
          : "SaaS Onboarding (Sin Empresa Asignada)",
        plan: selectedPlan,
        projects: assignedProjects,
      })
      .catch((err) =>
        console.error("Error enviando correo de bienvenida:", err),
      );

    return enrichDotnetUser(newUser);
  },

  async createCompany(dto, user) {
    const newCompanyId =
      companiesList.length > 0
        ? Math.max(...companiesList.map((c) => c.id)) + 1
        : 1;
    const newCompany = {
      id: newCompanyId,
      name: dto.name,
      rnc: dto.rnc || null,
      address: dto.address || null,
      phone: dto.phone || null,
      email: dto.email || user?.email || null,
      createdAt: new Date().toISOString(),
    };
    companiesList.push(newCompany);

    if (user) {
      const u = mockUsers.find(
        (x) =>
          String(x.id) === String(user.id || user.sub) ||
          x.email === user.email,
      );
      if (u) {
        u.companyId = newCompany.id;
        u.companyName = newCompany.name;
        u.role = "Admin";
      }
    }

    return newCompany;
  },

  async updateUser(id, data, performedBy, token) {
    const numId = parseInt(id);
    let index = mockUsers.findIndex((u) => u.id === numId);
    let current =
      index !== -1 ? mockUsers[index] : await this.getUserById(id, token);
    if (!current) {
      current = {
        id: numId,
        firstName: data.firstName || "Usuario",
        lastName: data.lastName || "",
        fullName: `${data.firstName || ""} ${data.lastName || ""}`.trim(),
        email: data.email || `usuario${numId}@cuadreenv.com`,
        userName: data.userName || data.email,
        role: data.role || "Employee",
        companyId: data.companyId !== undefined ? Number(data.companyId) : 1,
        active: true,
      };
    }

    // Resolver companyId: conservar companyId previo si no viene en payload; solo null si se desasigna explícitamente (null o 0)
    const previousCompanyId = current.companyId !== undefined ? current.companyId : current.CompanyId;
    let targetCompanyId = previousCompanyId;
    if (data.companyId === null || data.companyId === 0) {
      targetCompanyId = null;
    } else if (data.companyId !== undefined && data.companyId !== "") {
      targetCompanyId = Number(data.companyId);
    }

    // Invalidar sesiones anteriores si cambia la compañía
    if (previousCompanyId !== undefined && previousCompanyId !== null && targetCompanyId !== previousCompanyId) {
      sessionService.invalidateUserSessions(numId);
      sessionService.invalidateUserSessions(id);
    }

    // Resolver módulos: no perder módulos granulares, conservar literales
    const currentModules = readModuleAssignment(current);
    const incomingModules = readModuleAssignment(data);
    const mergedModules = incomingModules.provided
      ? incomingModules.modules
      : currentModules.modules;
    const mergedModulesJson = JSON.stringify(mergedModules);

    let fn = data.firstName;
    let ln = data.lastName;
    if ((!fn || !ln) && data.fullName) {
      const parts = String(data.fullName).trim().split(" ");
      fn = fn || parts[0] || "Usuario";
      ln = ln || parts.slice(1).join(" ") || "";
    }

    const contractPayload = {
      userId: numId,
      id: numId,
      identification: data.identification !== undefined ? data.identification : (current.identification ?? null),
      email: data.email ?? current.email,
      companyId: targetCompanyId,
      role: data.role ?? current.role,
      isSuperUser: Boolean(data.isSuperUser !== undefined ? data.isSuperUser : (current.isSuperUser ?? false)),
      allowedModules: mergedModules,
      allowedModulesJson: mergedModulesJson,
      active: data.active !== undefined ? Boolean(data.active) : Boolean(current.active ?? true),
      isDeleted: Boolean(current.isDeleted ?? false),
      ...data,
    };

    try {
      const dotnetRes = await callDotnet(
        `/v1/users/${id}`,
        {
          method: "PUT",
          body: JSON.stringify(contractPayload),
        },
        token,
      );

      if (dotnetRes) {
        if (current && incomingModules.provided) {
          current.allowedModules = mergedModules;
          current.modules = mergedModules;
          current.modulesExplicitlyAssigned = true;
          current.allowedModuleJson = mergedModulesJson;
          current.allowedModulesJson = mergedModulesJson;
          current.AllowedModulesJson = mergedModulesJson;
        }
        invalidateUsersCache();
      }
    } catch (error) {
      if (!shouldRetryLocallyWithDevBypass(error, performedBy)) {
        throw error;
      }
      logger.warn(
        "[DotnetProxy] Fallo al actualizar en API .NET, usando persistencia LocalDB/local.",
      );
    }

    try {
      const dbUsers = querySqlLocalDb(true);
      const existsInDb = dbUsers?.some((u) => (u.Id || u.id) === numId);
      if (existsInDb) {
        const cleanFn = String(fn || current.firstName || "").replace(/'/g, "''");
        const cleanLn = String(ln || current.lastName || "").replace(/'/g, "''");
        const rawRole = String(data.role || current.role || "Admin");
        const role = (rawRole === "SuperAdmin" ? "Admin" : rawRole).replace(/'/g, "''");
        const cidSql = targetCompanyId === null ? "NULL" : String(targetCompanyId);
        const phone = String(data.phoneNumber || data.phone || current.phoneNumber || "").replace(
          /'/g,
          "''",
        );
        const ident = String(data.identification !== undefined ? data.identification : (current.identification || "")).replace(/'/g, "''");
        const email = String(data.email || current.email || "")
          .toLowerCase()
          .replace(/'/g, "''");
        const gender = (data.gender || current.gender) === "Masculino" ? "M" : "F";
        const modBySql = String(performedBy?.email || performedBy?.sub || performedBy?.id || "System").replace(/'/g, "''");

        let modulesSqlUpdate = "";
        if (incomingModules.provided) {
          modulesSqlUpdate = `, AllowedModulesJson = N'${String(mergedModulesJson).replace(/'/g, "''")}'`;
        }

        const updateSqlCuadre = `UPDATE Users SET FirstName = N'${cleanFn}', LastName = N'${cleanLn}', Role = N'${role}', CompanyId = ${cidSql}, PhoneNumber = N'${phone}', Identification = N'${ident}', Email = N'${email}', Gender = '${gender}', ModificationDate = GETDATE(), ModifiedBy = N'${modBySql}'${modulesSqlUpdate} WHERE Id = ${numId};`;
        const updateSqlOnion = `UPDATE Users SET FirstName = N'${cleanFn}', LastName = N'${cleanLn}', Role = N'${role}', CompanyId = ${cidSql}, PhoneNumber = N'${phone}', Identification = N'${ident}', Email = N'${email}', Gender = '${gender}', ModificationDate = GETDATE(), ModifiedBy = N'${modBySql}'${modulesSqlUpdate} WHERE Id = ${numId};`;

        try {
          executeSql(updateSqlCuadre, "CuadreEnv");
        } catch (dbErr: any) {
          logger.warn({ err: dbErr.message }, "[DotnetProxy] Error actualizando en CuadreEnv DB");
        }
        try {
          executeSql(updateSqlOnion, "onionCrud");
        } catch (_) {}

        invalidateUsersCache();
      }
    } catch (err: any) {
      logger.warn(
        { err: err.message },
        `[DotnetProxy] Error actualizando usuario #${id} en LocalDB`,
      );
    }

    const company = companiesList.find(
      (c) => c.id === targetCompanyId,
    ) || (targetCompanyId ? {
      id: targetCompanyId,
      name: `Compañía #${targetCompanyId}`,
    } : null);

    let updatedAssignedProjects = current.assignedProjects || [];
    if (Array.isArray(data.assignedProjects)) {
      updatedAssignedProjects = data.assignedProjects;
    } else if (Array.isArray(data.projectIds)) {
      updatedAssignedProjects = data.projectIds.map((pid) => {
        const existing = (current.assignedProjects || []).find(
          (p) => p.projectId === pid,
        );
        if (existing) return existing;
        const prj = projectsList.find((p) => p.id === pid);
        return {
          projectId: pid,
          projectName: prj ? prj.name : pid,
          price: prj ? prj.price : 0,
          status: current.active ? "active" : "pending",
          assignedAt: new Date().toISOString(),
        };
      });
    }

    const totalPrjPrice = updatedAssignedProjects.reduce(
      (sum, p) => sum + Number(p.price || 0),
      0,
    );
    const updatedPlan = data.plan
      ? {
          ...current.plan,
          ...data.plan,
          price:
            data.plan.price !== undefined
              ? Number(data.plan.price)
              : totalPrjPrice > 0
                ? totalPrjPrice
                : current.plan?.price,
        }
      : data.planPrice !== undefined || data.planName
        ? {
            ...current.plan,
            name: data.planName || current.plan?.name,
            price:
              data.planPrice !== undefined
                ? Number(data.planPrice)
                : totalPrjPrice > 0
                  ? totalPrjPrice
                  : current.plan?.price,
          }
        : current.plan;

    const updated = {
      ...current,
      userId: numId,
      id: numId,
      firstName: fn || current.firstName,
      lastName: ln || current.lastName,
      fullName:
        data.fullName ||
        `${fn || current.firstName} ${ln || current.lastName}`.trim(),
      email: data.email ? data.email.toLowerCase() : current.email,
      userName: data.userName || current.userName,
      phoneNumber:
        data.phoneNumber !== undefined ? data.phoneNumber : current.phoneNumber,
      identification:
        data.identification !== undefined
          ? data.identification
          : current.identification,
      Identification:
        data.identification !== undefined
          ? data.identification
          : current.identification,
      birthDate:
        data.birthDate !== undefined ? data.birthDate : current.birthDate,
      gender: data.gender || current.gender,
      role: data.role || current.role,
      isSuperUser: Boolean(data.isSuperUser !== undefined ? data.isSuperUser : current.isSuperUser),
      companyId: targetCompanyId,
      CompanyId: targetCompanyId,
      companyName: company ? company.name : null,
      address: data.address !== undefined ? data.address : current.address,
      city: data.city !== undefined ? data.city : current.city,
      country: data.country !== undefined ? data.country : current.country,
      ipAddress:
        data.ipAddress !== undefined ? data.ipAddress : current.ipAddress,
      latitude:
        data.latitude !== undefined ? Number(data.latitude) : current.latitude,
      longitude:
        data.longitude !== undefined
          ? Number(data.longitude)
          : current.longitude,
      operatingLocation:
        data.operatingLocation !== undefined
          ? data.operatingLocation
          : current.operatingLocation,
      plan: updatedPlan,
      assignedProjects: updatedAssignedProjects,
      active: data.active !== undefined ? Boolean(data.active) : Boolean(current.active),
      isDeleted: Boolean(current.isDeleted || false),
      creationDate: current.creationDate || new Date().toISOString(),
      createBy: current.createBy || "System",
      modificationDate: new Date().toISOString(),
      modifiedBy: String(performedBy?.sub || performedBy?.id || "1"),
      allowedModules: mergedModules,
      allowed_modules: mergedModules,
      modules: mergedModules,
      modulesExplicitlyAssigned: incomingModules.provided || currentModules.provided,
      allowedModuleJson: mergedModulesJson,
      allowedModulesJson: mergedModulesJson,
      AllowedModulesJson: mergedModulesJson,
    };

    if (index !== -1) {
      mockUsers[index] = updated;
    } else {
      mockUsers.push(updated);
    }
    invalidateUsersCache();
    return enrichDotnetUser(updated);
  },

  async toggleStatus(id, active, performedBy, token) {
    const strId = String(id || '').trim();
    const currentId = String(performedBy?.sub || performedBy?.id || "");
    if (!active && (strId === currentId || String(performedBy?.userId) === strId)) {
      throw new Error(
        "No puedes desactivar tu propia cuenta de usuario conectada actualmente.",
      );
    }

    const user = await this.getUserById(id, token);
    const resolvedNumId = user?.id ? Number(user.id) : (parseInt(strId, 10) || null);

    try {
      const dotnetRes = await callDotnet(
        `/v1/users/${encodeURIComponent(strId)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ active }),
        },
        token,
      );

      if (dotnetRes) {
        invalidateUsersCache();
      }
    } catch (error) {
      logger.warn(
        "[DotnetProxy] Fallo al alternar estatus en API .NET, aplicando persistencia directa.",
      );
    }

    const cleanModBy = String(performedBy?.email || currentId || "1").replace(/'/g, "''");

    // 1. Persistir cambio en SQL Server LocalDB de forma directa e inmediata
    try {
      if (resolvedNumId && resolvedNumId > 0) {
        const updateSql = `UPDATE Users SET Active = ${active ? 1 : 0}${active ? ", IsDeleted = 0" : ""}, ModificationDate = GETDATE(), ModifiedBy = N'${cleanModBy}' WHERE Id = ${resolvedNumId};`;
        executeSql(updateSql, "CuadreEnv");
        try {
          executeSql(updateSql, "onionCrud");
        } catch (_) {}
      }
    } catch (err: any) {
      logger.warn(
        { err: err.message },
        `[DotnetProxy] Error actualizando estatus en LocalDB para usuario #${id}`,
      );
    }

    // 2. Si se está reactivando y estaba en deletedMockUsers, moverlo de vuelta a mockUsers
    if (active && resolvedNumId) {
      const delIdx = deletedMockUsers.findIndex((u) => u.id === resolvedNumId);
      if (delIdx !== -1) {
        const [restored] = deletedMockUsers.splice(delIdx, 1);
        restored.active = true;
        restored.isDeleted = false;
        restored.modificationDate = new Date().toISOString();
        restored.modifiedBy = currentId || "1";
        if (!mockUsers.some((u) => u.id === resolvedNumId)) {
          mockUsers.unshift(restored);
        }
      }
    }

    // 3. Actualizar también en mockUsers si existe en memoria
    let userInMock = resolvedNumId ? mockUsers.find((u) => u.id === resolvedNumId) : null;
    if (!userInMock && user) {
      userInMock = { ...user };
      mockUsers.unshift(userInMock);
    }

    if (userInMock) {
      userInMock.active = Boolean(active);
      if (active) userInMock.isDeleted = false;
      userInMock.modificationDate = new Date().toISOString();
      userInMock.modifiedBy = currentId || "1";
    }

    // 4. Si se desactiva, invalidar sesiones del usuario inmediatamente
    if (!active && resolvedNumId) {
      sessionService.invalidateUserSessions(resolvedNumId);
      sessionService.invalidateUserSessions(strId);
    }

    invalidateUsersCache();

    return enrichDotnetUser({
      ...(user || {}),
      ...(userInMock || {}),
      id: resolvedNumId || id,
      active: Boolean(active),
      isDeleted: active ? false : Boolean(user?.isDeleted ?? false),
    });
  },

  async deleteUser(id, performedBy, token) {
    const strId = String(id || '').trim();
    const currentId = String(performedBy?.sub || performedBy?.id || "");
    if (strId === currentId || String(performedBy?.userId) === strId) {
      throw new Error(
        "No puedes eliminar tu propia cuenta de usuario conectada actualmente.",
      );
    }

    const user = await this.getUserById(id, token);
    const resolvedNumId = user?.id ? Number(user.id) : (parseInt(strId, 10) || null);

    try {
      const dotnetRes = await callDotnet(
        `/v1/users/${encodeURIComponent(strId)}`,
        {
          method: "DELETE",
        },
        token,
      );

      if (dotnetRes) {
        invalidateUsersCache();
      }
    } catch (error) {
      if (!shouldRetryLocallyWithDevBypass(error, performedBy)) {
        throw error;
      }
      logger.warn(
        "[DotnetProxy] Fallo al eliminar en API .NET, usando persistencia LocalDB/local.",
      );
    }

    const cleanModBy = String(performedBy?.email || currentId || "1").replace(/'/g, "''");

    try {
      if (resolvedNumId && resolvedNumId > 0) {
        const deleteSql = `UPDATE Users SET IsDeleted = 1, Active = 0, ModificationDate = GETDATE(), ModifiedBy = N'${cleanModBy}' WHERE Id = ${resolvedNumId};`;
        executeSql(deleteSql, "CuadreEnv");
        try {
          executeSql(deleteSql, "onionCrud");
        } catch (_) {}
      }
    } catch (err: any) {
      logger.warn(
        { err: err.message },
        `[DotnetProxy] Error eliminando usuario #${id} en LocalDB`,
      );
    }

    const index = resolvedNumId ? mockUsers.findIndex((u) => u.id === resolvedNumId) : -1;
    let removedUser: any = null;
    if (index !== -1) {
      const [removed] = mockUsers.splice(index, 1);
      removed.isDeleted = true;
      removed.active = false;
      removed.modificationDate = new Date().toISOString();
      removed.modifiedBy = currentId || "1";
      deletedMockUsers.unshift({
        ...removed,
        deletedAt: new Date().toISOString(),
      });
      removedUser = removed;
    } else if (user) {
      const removed = {
        ...user,
        isDeleted: true,
        active: false,
        deletedAt: new Date().toISOString(),
        modificationDate: new Date().toISOString(),
        modifiedBy: currentId || "1",
      };
      deletedMockUsers.unshift(removed);
      removedUser = removed;
    }

    // Invalidad sesiones del usuario eliminado
    if (resolvedNumId) {
      sessionService.invalidateUserSessions(resolvedNumId);
      sessionService.invalidateUserSessions(strId);
    }

    invalidateUsersCache();

    return {
      id: resolvedNumId || id,
      deleted: true,
      user: removedUser || { id: resolvedNumId || id },
    };
  },

  async resetPassword(id, reqBody, performedBy, token) {
    try {
      const dotnetRes = await callDotnet(
        `/v1/users/${id}/reset-password`,
        {
          method: "POST",
          body: JSON.stringify(reqBody),
        },
        token,
      );

      if (dotnetRes && dotnetRes.data) return dotnetRes.data;
    } catch (error) {
      if (!shouldRetryLocallyWithDevBypass(error, performedBy)) {
        throw error;
      }
      console.warn(
        "La API principal bloqueó el reset por política de compañía; usando datos locales de respaldo.",
        error.message,
      );
    }

    const user = mockUsers.find((u) => u.id === parseInt(id));
    if (!user) return null;

    const tempPassword =
      reqBody?.temporaryPassword ||
      "Cuadre$" + Math.floor(1000 + Math.random() * 9000);
    user.modificationDate = new Date().toISOString();
    user.modifiedBy = String(performedBy?.sub || performedBy?.id || "1");

    return {
      result: reqBody?.sendByEmail ? "sent" : "temporary-provided",
      temporaryPassword: tempPassword,
    };
  },

  async syncSessionLogin(payload: { userId?: any; email?: string; ipAddress?: string; userAgent?: string; companyId?: any }) {
    const numId = parseInt(payload.userId);
    const clientIp = payload.ipAddress || "179.52.144.82";
    try {
      if (!isNaN(numId) && numId > 0) {
        executeSql(
          `UPDATE Users SET LastLoginIp = '${clientIp}', LastLoginAt = GETDATE() WHERE Id = ${numId};`,
        );
      } else if (payload.email) {
        const cleanEmail = payload.email.replace(/'/g, "''");
        executeSql(
          `UPDATE Users SET LastLoginIp = '${clientIp}', LastLoginAt = GETDATE() WHERE LOWER(Email) = LOWER('${cleanEmail}');`,
        );
      }
    } catch (err: any) {
      logger.warn({ err: err.message }, "[DotnetProxy] Error actualizando LastLoginIp en SQL Server");
    }

    const userInMock = mockUsers.find(
      (u) => (numId > 0 && u.id === numId) || (payload.email && u.email?.toLowerCase() === payload.email.toLowerCase()),
    );
    if (userInMock) {
      userInMock.lastLoginIp = clientIp;
      userInMock.ipAddress = clientIp;
      userInMock.lastLoginAt = new Date().toISOString();
    }
    invalidateUsersCache();
    return { success: true, userId: numId || userInMock?.id, ipAddress: clientIp, lastLoginAt: new Date().toISOString() };
  },

  async existsEmail(email, excludeId) {
    if (!email) return false;
    const term = email.toLowerCase().trim();
    try {
      const dotnetRes = await callDotnet(
        `/v1/users?q=${encodeURIComponent(term)}&page=1&pageSize=10`,
      );
      const items = dotnetRes?.items || dotnetRes?.data?.items || [];
      const match = items.find(
        (u: any) =>
          u.email?.toLowerCase() === term &&
          (!excludeId || String(u.id) !== String(excludeId)),
      );
      if (match) return true;
    } catch (_) {}

    return mockUsers.some(
      (u) =>
        u.email.toLowerCase() === term &&
        (!excludeId || u.id !== parseInt(excludeId)),
    );
  },

  async existsUsername(username, excludeId) {
    if (!username) return false;
    const term = username.toLowerCase().trim();
    try {
      const dotnetRes = await callDotnet(
        `/v1/users?q=${encodeURIComponent(term)}&page=1&pageSize=10`,
      );
      const items = dotnetRes?.items || dotnetRes?.data?.items || [];
      const match = items.find(
        (u: any) =>
          (u.userName?.toLowerCase() === term ||
            u.email?.toLowerCase() === term) &&
          (!excludeId || String(u.id) !== String(excludeId)),
      );
      if (match) return true;
    } catch (_) {}

    return mockUsers.some(
      (u) =>
        u.userName.toLowerCase() === term &&
        (!excludeId || u.id !== parseInt(excludeId)),
    );
  },

  getRoles(companyId?: number) {
    const roles = rbacService.getRoles(companyId);
    return roles.map((r) => ({
      id: r.name,
      name: r.name,
      description: r.description,
      companyId: r.companyId,
      modules: r.modules,
      permissions: r.permissions,
      isSystemRole: r.isSystemRole,
    }));
  },

  getCompanies() {
    return companiesList;
  },

  getProjects() {
    return projectsList;
  },

  createProject(projectData, user) {
    const rawId = (
      projectData.id ||
      `PRJ-${String(projectData.name || "PLATFORM")
        .slice(0, 7)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")}`
    ).trim();
    let finalId = rawId.startsWith("PRJ-") ? rawId : `PRJ-${rawId}`;
    let counter = 1;
    while (projectsList.some((p) => p.id === finalId)) {
      finalId = `${rawId}-${counter++}`;
    }

    const newProject = {
      id: finalId,
      name: projectData.name || "Nuevo Proyecto SaaS",
      shortName: projectData.shortName || projectData.name || "SaaS",
      description:
        projectData.description ||
        "Plataforma disponible para alquiler a clientes",
      icon: projectData.icon || "layers",
      price: Number(projectData.price) || 49,
      currency: projectData.currency || "USD",
      billingCycle: projectData.billingCycle || "mensual",
      category: projectData.category || "General",
      badgeColor: projectData.badgeColor || "#4B3FDE",
      status: projectData.status || "active",
      features: Array.isArray(projectData.features)
        ? projectData.features
        : projectData.features
          ? String(projectData.features)
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [
              "Acceso Cloud 24/7",
              "Copias de seguridad automáticas",
              "Soporte técnico",
            ],
      createdAt: new Date().toISOString(),
      createdBy: user?.name || user?.email || "Admin",
    };

    projectsList.push(newProject);
    return newProject;
  },

  updateProject(id, projectData, user) {
    const index = projectsList.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const existing = projectsList[index];
    const updated = {
      ...existing,
      ...projectData,
      id: existing.id, // ID no cambia
      price:
        projectData.price !== undefined
          ? Number(projectData.price)
          : existing.price,
      features: Array.isArray(projectData.features)
        ? projectData.features
        : projectData.features
          ? String(projectData.features)
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : existing.features,
      updatedAt: new Date().toISOString(),
      updatedBy: user?.name || user?.email || "Admin",
    };

    projectsList[index] = updated;
    return updated;
  },

  deleteProject(id, user) {
    const index = projectsList.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const deleted = projectsList.splice(index, 1)[0];
    return deleted;
  },

  async findUserForAuth(identifier) {
    if (!identifier) return null;
    const term = identifier.toLowerCase().trim();

    // La base persistida es autoritativa para que los cambios de módulos se
    // reflejen en el próximo login/refresh y no se emitan JWT con claims viejos.
    try {
      const dbUsers = querySqlLocalDb(true);
      if (dbUsers && dbUsers.length > 0) {
        const found = dbUsers.find(
          (u) =>
            (u.Email || u.email)?.toLowerCase().trim() === term ||
            (u.UserName || u.userName)?.toLowerCase().trim() === term,
        );
        if (found) {
          const enriched = enrichDotnetUser({
            id: found.Id ?? found.id,
            firstName: found.FirstName ?? found.firstName ?? "",
            lastName: found.LastName ?? found.lastName ?? "",
            fullName:
              `${found.FirstName ?? found.firstName ?? ""} ${found.LastName ?? found.lastName ?? ""}`.trim() ||
              found.UserName ||
              found.userName ||
              found.Email ||
              found.email,
            email: found.Email ?? found.email,
            userName: found.UserName ?? found.userName,
            role: found.Role ?? found.role ?? "Admin",
            companyId: found.CompanyId ?? found.companyId,
            active: Boolean(found.Active ?? found.active),
            lastLoginAt: found.LastLoginAt ?? found.lastLoginAt,
            isSuperUser: Boolean(found.IsSuperUser ?? found.isSuperUser),
            AllowedModulesJson: found.AllowedModulesJson ?? found.allowedModulesJson ?? found.allowedModuleJson,
            allowedModulesJson: found.AllowedModulesJson ?? found.allowedModulesJson ?? found.allowedModuleJson,
            allowedModuleJson: found.AllowedModulesJson ?? found.allowedModuleJson ?? found.allowedModuleJson,
          });
          return {
            ...enriched,
            passwordHash: found.PasswordHash ?? found.passwordHash,
          };
        }
      }
    } catch (err: any) {
      logger.warn(
        { err: err.message },
        "[DotnetProxy] Error buscando usuario para auth en LocalDB",
      );
    }

    // 2. Consultar API .NET si la persistencia local no devolvió el usuario.
    try {
      const dotnetRes = await callDotnet(
        `/v1/users?q=${encodeURIComponent(term)}&page=1&pageSize=5`,
      );
      const rawItems = dotnetRes?.items || dotnetRes?.data?.items || [];
      const found = rawItems.find(
        (u) =>
          u.email?.toLowerCase() === term || u.userName?.toLowerCase() === term,
      );
      if (found) {
        const enriched = enrichDotnetUser(found);
        return {
          ...enriched,
          passwordHash: found.passwordHash ?? found.PasswordHash,
        };
      }
    } catch (_) {}

    // 3. Solo usar memoria como respaldo cuando las fuentes persistidas no respondan.
    const mockFound = mockUsers.find(
      (u) =>
        u.email?.toLowerCase() === term || u.userName?.toLowerCase() === term,
    );
    if (mockFound) {
      const enriched = enrichDotnetUser(mockFound);
      return {
        ...enriched,
        passwordHash: mockFound.passwordHash ?? mockFound.PasswordHash,
        temporaryPassword: mockFound.temporaryPassword,
      };
    }

    return null;
  },

  // Gestión de Pagos y Suscripciones de Clientes
  async getUserPayments(userId) {
    const uId = parseInt(userId);
    const user = await this.getUserById(uId);
    const payments = mockPayments.filter((p) => p.userId === uId);
    payments.sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));

    const totalPaid = payments
      .filter((p) => p.status === "completed")
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    return {
      userId: uId,
      userPlan: user?.plan || null,
      assignedProjects: user?.assignedProjects || [],
      summary: {
        totalPaid,
        paymentsCount: payments.length,
        currentStatus: user?.plan?.status || "unknown",
        nextBillingDate: user?.plan?.nextBillingDate || null,
        lastPaymentDate: user?.plan?.lastPaymentDate || null,
        daysOverdue: user?.plan?.daysOverdue || 0,
        amountOwed: user?.plan?.amountOwed || 0,
      },
      payments,
    };
  },

  async recordPayment(userId, paymentData, performedBy) {
    const uId = parseInt(userId);
    const user = await this.getUserById(uId);

    const amount = Number(paymentData.amount || user?.plan?.price || 0);
    const targetScope =
      paymentData.targetScope || (paymentData.projectId ? "single" : "all");

    // Resolver projectIds y projectNames cubiertos
    let projectIds = [];
    if (
      Array.isArray(paymentData.projectIds) &&
      paymentData.projectIds.length > 0
    ) {
      projectIds = paymentData.projectIds;
    } else if (paymentData.projectId) {
      projectIds = [paymentData.projectId];
    } else if (user?.assignedProjects && user.assignedProjects.length > 0) {
      projectIds = user.assignedProjects.map((p) => p.projectId);
    }

    const projectNames = projectIds.map((pid) => {
      const prj =
        projectsList.find((p) => p.id === pid) ||
        user?.assignedProjects?.find((p) => p.projectId === pid);
      return prj ? prj.name || prj.projectName : pid;
    });

    const newPayment = {
      id: `PAY-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: uId,
      userName: user ? user.fullName : paymentData.userName || "Cliente",
      userEmail: user ? user.email : paymentData.userEmail || "",
      companyName: user
        ? user.companyName || "SaaS Onboarding"
        : paymentData.companyName || "Sin Empresa",
      amount,
      currency: paymentData.currency || user?.plan?.currency || "USD",
      planName:
        paymentData.planName ||
        user?.plan?.name ||
        (projectNames.length > 1
          ? `Multi-Proyecto (${projectNames.length})`
          : projectNames[0] || "SaaS"),
      targetScope,
      projectIds,
      projectNames,
      paymentDate: paymentData.paymentDate || new Date().toISOString(),
      periodCovered:
        paymentData.periodCovered ||
        `Mes ${new Date().toLocaleString("es-ES", { month: "long" })} ${new Date().getFullYear()}`,
      method: paymentData.method || "Transferencia Bancaria",
      reference:
        paymentData.reference ||
        `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
      status: "completed",
      notes: paymentData.notes || "Pago registrado manualmente",
    };

    mockPayments.unshift(newPayment);

    // Actualizar estado de los proyectos y del usuario
    if (user) {
      if (!user.assignedProjects) user.assignedProjects = [];

      if (targetScope === "single" && projectIds.length > 0) {
        user.assignedProjects.forEach((p) => {
          if (projectIds.includes(p.projectId)) {
            p.status = "active";
            p.lastPaymentDate = newPayment.paymentDate;
          }
        });
      } else {
        user.assignedProjects.forEach((p) => {
          p.status = "active";
          p.lastPaymentDate = newPayment.paymentDate;
        });
      }

      // Si todos los proyectos están activos o targetScope es 'all', reactivar la cuenta
      const allActive =
        user.assignedProjects.length === 0 ||
        user.assignedProjects.every((p) => p.status === "active");
      if (allActive || targetScope === "all") {
        if (!user.plan) {
          user.plan = {
            name: "Pro",
            price: amount,
            currency: "USD",
            billingCycle: "mensual",
          };
        }
        user.plan.status = "paid";
        user.plan.accessBlocked = false;
        user.active = true; // DESBLOQUEAR INMEDIATAMENTE
        delete user.plan.blockReason;
        delete user.plan.graceDaysRemaining;
        delete user.plan.graceNotice;
        delete user.plan.daysOverdue;
        delete user.plan.amountOwed;
        user.plan.lastPaymentDate = newPayment.paymentDate;
        const nextDate = new Date();
        nextDate.setDate(nextDate.getDate() + 30);
        user.plan.nextBillingDate = nextDate.toISOString().split("T")[0];
      }
    }

    return newPayment;
  },

  getAllPayments(query = {}) {
    let list = [...mockPayments];
    if (query.q) {
      const q = query.q.toLowerCase();
      list = list.filter(
        (p) =>
          p.userName.toLowerCase().includes(q) ||
          p.userEmail.toLowerCase().includes(q) ||
          p.companyName.toLowerCase().includes(q) ||
          p.reference.toLowerCase().includes(q),
      );
    }
    if (query.status && query.status !== "all") {
      list = list.filter((p) => p.status === query.status);
    }
    list.sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));
    return list;
  },

  // Reportería Global del Sistema
  getReportsSummary() {
    const totalUsers = mockUsers.length;
    const activeUsers = mockUsers.filter((u) => u.active).length;
    const inactiveUsers = mockUsers.filter((u) => !u.active).length;
    const overdueUsers = mockUsers.filter((u) => u.plan?.status === "overdue");
    const overdueCount = overdueUsers.length;

    const totalDebt = overdueUsers.reduce(
      (sum, u) => sum + Number(u.plan?.amountOwed || u.plan?.price || 0),
      0,
    );
    const mrr = mockUsers
      .filter((u) => u.active && u.plan?.price)
      .reduce((sum, u) => sum + Number(u.plan.price), 0);

    const totalCollected = mockPayments
      .filter((p) => p.status === "completed")
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    // Desglose por plan
    const planBreakdown = {
      Básico: { count: 0, revenue: 0, price: 29 },
      Pro: { count: 0, revenue: 0, price: 79 },
      Enterprise: { count: 0, revenue: 0, price: 199 },
      Personalizado: { count: 0, revenue: 0, price: 0 },
    };

    mockUsers.forEach((u) => {
      const pName = u.plan?.name || "Básico";
      if (!planBreakdown[pName]) {
        planBreakdown[pName] = {
          count: 0,
          revenue: 0,
          price: u.plan?.price || 0,
        };
      }
      planBreakdown[pName].count += 1;
      if (u.active) {
        planBreakdown[pName].revenue += Number(u.plan?.price || 0);
      }
    });

    const overdueList = overdueUsers.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      userName: u.userName,
      phoneNumber: u.phoneNumber,
      companyName: u.companyName || "Sin Empresa",
      planName: u.plan?.name || "SaaS",
      amountOwed: u.plan?.amountOwed || u.plan?.price || 0,
      daysOverdue: u.plan?.daysOverdue || 22,
      nextBillingDate: u.plan?.nextBillingDate || "2026-08-15",
    }));

    // Cobros recientes
    const recentPayments = [...mockPayments]
      .sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate))
      .slice(0, 30);

    return {
      kpis: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        overdueCount,
        totalDebt,
        mrr,
        totalCollected,
        activeSessionsToday: mockUsers.filter(
          (u) =>
            u.lastLoginAt &&
            new Date(u.lastLoginAt) > new Date(Date.now() - 86400000),
        ).length,
      },
      planBreakdown,
      overdueList,
      recentPayments,
    };
  },

  // Módulo de Soporte, Quejas y HelpDesk
  getTickets(query = {}) {
    let list = [...mockTickets];
    if (query.q) {
      const q = query.q.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.userName.toLowerCase().includes(q) ||
          t.companyName.toLowerCase().includes(q) ||
          t.ticketNumber.toLowerCase().includes(q),
      );
    }
    if (query.status && query.status !== "all") {
      list = list.filter(
        (t) => t.status.toLowerCase() === query.status.toLowerCase(),
      );
    }
    if (query.priority && query.priority !== "all") {
      list = list.filter(
        (t) => t.priority.toLowerCase() === query.priority.toLowerCase(),
      );
    }
    if (query.category && query.category !== "all") {
      list = list.filter(
        (t) => t.category.toLowerCase() === query.category.toLowerCase(),
      );
    }
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return list;
  },

  getTicketById(id) {
    return mockTickets.find(
      (t) =>
        t.id === id ||
        String(t.ticketNumber).replace("#", "") === String(id).replace("#", ""),
    );
  },

  createTicket(ticketData, user) {
    const nextNum = 200 + mockTickets.length + 1;
    const newTicket = {
      id: `TCK-${nextNum}`,
      ticketNumber: `#${nextNum}`,
      userId: user?.id || ticketData.userId || 1,
      userName: user?.fullName || ticketData.userName || "Usuario",
      userEmail: user?.email || ticketData.userEmail || "",
      companyName: user?.companyName || ticketData.companyName || "Sin Empresa",
      title: ticketData.title,
      description: ticketData.description,
      category: ticketData.category || "General",
      priority: ticketData.priority || "Media",
      status: "Abierto",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      assignedTo: ticketData.assignedTo || "Equipo de Soporte",
      responses: [
        {
          id: 1,
          sender: user?.fullName || ticketData.userName || "Usuario",
          senderType: "user",
          message: ticketData.description,
          timestamp: new Date().toISOString(),
        },
      ],
    };
    mockTickets.unshift(newTicket);
    return newTicket;
  },

  updateTicket(id, updateData, user) {
    const ticket = this.getTicketById(id);
    if (!ticket) return null;

    if (updateData.status) ticket.status = updateData.status;
    if (updateData.priority) ticket.priority = updateData.priority;
    if (updateData.assignedTo) ticket.assignedTo = updateData.assignedTo;
    ticket.updatedAt = new Date().toISOString();

    return ticket;
  },

  addTicketResponse(id, { message, sender, senderType }, user) {
    const ticket = this.getTicketById(id);
    if (!ticket) return null;

    const newResponse = {
      id: ticket.responses.length + 1,
      sender: sender || user?.fullName || "Admin Soporte",
      senderType: senderType || "admin",
      message,
      timestamp: new Date().toISOString(),
    };

    ticket.responses.push(newResponse);
    ticket.updatedAt = new Date().toISOString();
    return newResponse;
  },

  // Verificación Central de Licencia para Backends Satélites (ej. CuadreEnv)
  async verifySatelliteLicense({
    clientEmail,
    clientId,
    projectCode,
    satelliteApiKey,
  }) {
    if (!projectCode) {
      return {
        hasAccess: false,
        paymentStatus: "INVALID_PROJECT",
        showAlert: true,
        message: "Código de proyecto no especificado",
      };
    }

    const project = projectsList.find(
      (p) => p.id.toUpperCase() === projectCode.toUpperCase(),
    );
    if (!project) {
      return {
        hasAccess: false,
        paymentStatus: "PROJECT_NOT_FOUND",
        showAlert: true,
        message: `El proyecto "${projectCode}" no existe en el catálogo central`,
      };
    }

    let user = null;
    if (clientId) {
      user = await this.getUserById(clientId);
    } else if (clientEmail) {
      user = await this.findUserForAuth(clientEmail);
    }

    if (!user) {
      return {
        hasAccess: false,
        paymentStatus: "USER_NOT_FOUND",
        showAlert: true,
        message: "Cliente no registrado en el sistema central de licencias",
      };
    }

    // Verificar si tiene el proyecto asignado
    const assigned = user.assignedProjects?.find(
      (p) => p.projectId.toUpperCase() === projectCode.toUpperCase(),
    );
    if (!assigned) {
      return {
        hasAccess: false,
        paymentStatus: "UNASSIGNED",
        showAlert: true,
        client: {
          id: user.id,
          name: user.fullName,
          email: user.email,
          company: user.companyName,
        },
        project: { id: project.id, name: project.name },
        message: `El cliente no tiene contratado el proyecto "${project.name}". Acceso restringido.`,
      };
    }

    // Estado del plan y pagos
    const planStatus = user.plan?.status || (user.active ? "paid" : "overdue");
    const isPaid = planStatus === "paid" || planStatus === "active";
    const isGrace = planStatus === "grace_period";
    const daysOverdue =
      user.plan?.daysOverdue || (isGrace ? 3 : isPaid ? 0 : 14);

    if (isPaid) {
      return {
        hasAccess: true,
        paymentStatus: "UP_TO_DATE",
        showAlert: false,
        daysInGrace: 0,
        daysOverdue: 0,
        client: {
          id: user.id,
          name: user.fullName,
          email: user.email,
          company: user.companyName,
        },
        project: {
          id: project.id,
          name: project.name,
          price: project.price,
          currency: project.currency,
        },
        message: "Licencia activa y al día. No mostrar alertas de cobro.",
        validUntil: user.plan?.nextBillingDate || "2026-10-05",
      };
    }

    if (isGrace || daysOverdue <= 5) {
      const daysRemaining = Math.max(1, 5 - daysOverdue);
      return {
        hasAccess: true,
        paymentStatus: "GRACE_PERIOD",
        showAlert: true,
        daysInGrace: daysOverdue,
        daysRemainingInGrace: daysRemaining,
        client: {
          id: user.id,
          name: user.fullName,
          email: user.email,
          company: user.companyName,
        },
        project: {
          id: project.id,
          name: project.name,
          price: project.price,
          currency: project.currency,
        },
        message: `Período de gracia activo (${daysRemaining} días restantes antes de suspensión). Mostrar aviso suave.`,
      };
    }

    // Más de 5 días de retraso => Acceso Bloqueado / Suspendido
    return {
      hasAccess: false,
      paymentStatus: "SUSPENDED",
      showAlert: true,
      daysOverdue,
      client: {
        id: user.id,
        name: user.fullName,
        email: user.email,
        company: user.companyName,
      },
      project: {
        id: project.id,
        name: project.name,
        price: project.price,
        currency: project.currency,
      },
      message:
        "Servicio suspendido por falta de pago (> 5 días de mora). Acceso denegado.",
    };
  },

  // Reportería Detallada de Clientes
  async getReportsClients(query = {}) {
    let users = [...mockUsers];
    try {
      const dotnetRes = await callDotnet("/v1/users?page=1&pageSize=150");
      const raw = dotnetRes?.items || dotnetRes?.data?.items;
      if (Array.isArray(raw) && raw.length > 0) {
        users = raw.map(enrichDotnetUser);
      }
    } catch (_) {}

    if (
      query.projectId &&
      query.projectId !== "all" &&
      query.projectId !== "Todos"
    ) {
      users = users.filter((u) =>
        u.assignedProjects?.some((p) => p.projectId === query.projectId),
      );
    }
    if (query.status && query.status !== "all") {
      if (query.status === "paid")
        users = users.filter(
          (u) => u.plan?.status === "paid" || u.plan?.status === "active",
        );
      else if (query.status === "grace")
        users = users.filter((u) => u.plan?.status === "grace_period");
      else if (query.status === "overdue")
        users = users.filter((u) => u.plan?.status === "overdue");
    }
    if (query.q) {
      const q = query.q.toLowerCase().trim();
      users = users.filter(
        (u) =>
          u.fullName?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q) ||
          u.companyName?.toLowerCase().includes(q),
      );
    }

    return users.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      companyName: u.companyName,
      phoneNumber: u.phoneNumber || "(809) 000-0000",
      assignedProjects: u.assignedProjects || [],
      monthlyFee:
        (u.assignedProjects || []).reduce(
          (sum, p) => sum + Number(p.price || 0),
          0,
        ) || Number(u.plan?.price || 49),
      currency: u.plan?.currency || "USD",
      planName: u.plan?.name || "SaaS",
      paymentStatus:
        u.plan?.status === "paid"
          ? "Al Día"
          : u.plan?.status === "grace_period"
            ? "En Gracia"
            : "Suspendido",
      daysOverdue: u.plan?.daysOverdue || 0,
      active: u.active,
    }));
  },

  // Reportería Detallada de Proyectos
  async getReportsProjects() {
    let users = [...mockUsers];
    try {
      const dotnetRes = await callDotnet("/v1/users?page=1&pageSize=150");
      const raw = dotnetRes?.items || dotnetRes?.data?.items;
      if (Array.isArray(raw) && raw.length > 0) {
        users = raw.map(enrichDotnetUser);
      }
    } catch (_) {}

    return projectsList.map((project) => {
      const activeTenants = users.filter((u) =>
        u.assignedProjects?.some((p) => p.projectId === project.id),
      );
      const mrr = activeTenants.length * Number(project.price || 0);

      return {
        id: project.id,
        name: project.name,
        shortName: project.shortName,
        category: project.category,
        price: project.price,
        currency: project.currency,
        badgeColor: project.badgeColor,
        status: project.status,
        features: project.features || [],
        tenantsCount: activeTenants.length,
        monthlyRevenue: mrr,
        tenantsList: activeTenants.slice(0, 10).map((t) => ({
          id: t.id,
          name: t.fullName,
          company: t.companyName,
        })),
      };
    });
  },
};

export default dotnetProxy;
