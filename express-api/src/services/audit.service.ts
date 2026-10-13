// audit.service.ts - Sistema Central de Trazabilidad y Auditoría
import crypto from 'crypto';
import { AuditLogItem } from '../types';
import { logger } from '../utils/logger';

const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

function calculateEntryHash(previousHash: string, data: Record<string, any>): string {
  const payload = `${previousHash}|${data.id}|${data.action}|${data.entityType}|${data.entityId || ''}|${data.performedBy}|${data.timestamp}|${JSON.stringify(data.details || {})}`;
  return crypto.createHash('sha256').update(payload, 'utf8').digest('hex');
}

// Registro histórico inicial de auditoría para demostrar trazabilidad con hashes
let rawInitialLogs: Omit<AuditLogItem, 'previousHash' | 'currentHash'>[] = [
  {
    id: 'AUD-1001',
    action: 'LOGIN_SUCCESS',
    actionLabel: 'Inicio de Sesión',
    entityType: 'SECURITY',
    entityId: 'USR-1',
    description: 'Inicio de sesión administrativo exitoso en USM',
    performedBy: 'Admin Principal',
    userEmail: 'admin@cuadreenv.com',
    ipAddress: '192.168.1.45',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    status: 'SUCCESS',
    severity: 'INFO',
    timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
    details: { method: 'JWT_BEARER', role: 'Admin', scope: 'TOTAL_ACCESS' }
  },
  {
    id: 'AUD-1002',
    action: 'CREATE_PROJECT',
    actionLabel: 'Creación de Proyecto',
    entityType: 'PROJECT',
    entityId: 'PRJ-CUADRE',
    description: 'Registro de la plataforma "CuadreEnv SaaS" en el catálogo con canon de $49 USD/mes',
    performedBy: 'Admin Principal',
    userEmail: 'admin@cuadreenv.com',
    ipAddress: '192.168.1.45',
    status: 'SUCCESS',
    severity: 'MEDIUM',
    timestamp: new Date(Date.now() - 3600000 * 3).toISOString(),
    details: { projectId: 'PRJ-CUADRE', price: 49, currency: 'USD', category: 'Caja & Arqueos' }
  },
  {
    id: 'AUD-1003',
    action: 'RECORD_PAYMENT',
    actionLabel: 'Registro de Cobro',
    entityType: 'PAYMENT',
    entityId: 'PAY-1001',
    description: 'Cobro de suscripción registrado por $79 USD para Supermercado Central SRL',
    performedBy: 'Admin Principal',
    userEmail: 'admin@cuadreenv.com',
    ipAddress: '192.168.1.45',
    status: 'SUCCESS',
    severity: 'INFO',
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    details: { amount: 79, currency: 'USD', method: 'Transferencia BHD', reference: 'DEP-849201' }
  },
  {
    id: 'AUD-1004',
    action: 'SEND_INVOICE',
    actionLabel: 'Envío de Factura',
    entityType: 'INVOICE',
    entityId: 'INV-2026-091',
    description: 'Factura fiscal digital despachada vía Gmail a peliezer51@gmail.com',
    performedBy: 'Admin Principal',
    userEmail: 'admin@cuadreenv.com',
    ipAddress: '192.168.1.45',
    status: 'SUCCESS',
    severity: 'INFO',
    timestamp: new Date(Date.now() - 3600000 * 1.5).toISOString(),
    details: { to: 'peliezer51@gmail.com', invoiceNumber: 'INV-2026-091', amount: 108 }
  },
  {
    id: 'AUD-1005',
    action: 'LICENSE_VERIFIED',
    actionLabel: 'Verificación Satélite',
    entityType: 'LICENSE',
    entityId: 'PRJ-CUADRE',
    description: 'Consulta de licencia satélite para cliente admin@cuadreenv.com: Acceso concedido (Al Día)',
    performedBy: 'Satélite CuadreEnv Backend',
    userEmail: 'system@cuadreenv.com',
    ipAddress: '127.0.0.1',
    status: 'SUCCESS',
    severity: 'INFO',
    timestamp: new Date(Date.now() - 3600000 * 0.5).toISOString(),
    details: { projectCode: 'PRJ-CUADRE', paymentStatus: 'UP_TO_DATE', showAlert: false }
  }
];

let auditLogs: AuditLogItem[] = [];
let prevHash = GENESIS_HASH;
for (const item of rawInitialLogs) {
  const currentHash = calculateEntryHash(prevHash, item);
  auditLogs.push({
    ...item,
    previousHash: prevHash,
    currentHash
  });
  prevHash = currentHash;
}

let counter = 1006;

export interface LogParams {
  action?: string;
  actionLabel?: string;
  entityType?: 'USER' | 'PROJECT' | 'PAYMENT' | 'INVOICE' | 'SECURITY' | 'LICENSE' | 'ROLE';
  entityId?: string | number | null;
  description?: string;
  performedBy?: string;
  userEmail?: string;
  ipAddress?: string;
  userAgent?: string;
  status?: 'SUCCESS' | 'WARNING' | 'FAILED';
  severity?: 'INFO' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  details?: Record<string, any>;
}

export const auditService = {
  log({
    action,
    actionLabel,
    entityType,
    entityId,
    description,
    performedBy,
    userEmail,
    ipAddress = '127.0.0.1',
    userAgent = 'Web App Client',
    status = 'SUCCESS',
    severity = 'INFO',
    details = {}
  }: LogParams): AuditLogItem {
    const lastEntry = auditLogs.length > 0 ? auditLogs[auditLogs.length - 1] : null;
    const previousHash = lastEntry?.currentHash || GENESIS_HASH;
    const id = `AUD-${counter++}`;
    const timestamp = new Date().toISOString();

    const partialLog = {
      id,
      action: action || 'GENERIC_ACTION',
      actionLabel: actionLabel || action || 'Acción',
      entityType: entityType || 'SECURITY',
      entityId: entityId ? String(entityId) : null,
      description: description || 'Acción registrada en el sistema',
      performedBy: performedBy || 'Admin',
      userEmail: userEmail || 'admin@cuadreenv.com',
      ipAddress,
      userAgent,
      status,
      severity,
      timestamp,
      details
    };

    const currentHash = calculateEntryHash(previousHash, partialLog);

    const newLog: AuditLogItem = {
      ...partialLog,
      previousHash,
      currentHash
    };

    auditLogs.push(newLog);

    if (auditLogs.length > 2000) {
      auditLogs = auditLogs.slice(0, 2000);
    }

    logger.info({ auditId: newLog.id, action: newLog.action, user: newLog.performedBy }, `[AUDIT] ${newLog.actionLabel}: ${newLog.description}`);

    return newLog;
  },

  getLogs(query: Record<string, any> = {}) {
    let list = [...auditLogs];

    if (query.q) {
      const q = String(query.q).toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.id.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.actionLabel.toLowerCase().includes(q) ||
          item.performedBy.toLowerCase().includes(q) ||
          (item.userEmail && item.userEmail.toLowerCase().includes(q)) ||
          (item.entityId && String(item.entityId).toLowerCase().includes(q)) ||
          (item.ipAddress && item.ipAddress.includes(q))
      );
    }

    if (query.entityType && query.entityType !== 'all') {
      list = list.filter((item) => item.entityType === query.entityType);
    }

    if (query.severity && query.severity !== 'all') {
      list = list.filter((item) => item.severity === query.severity);
    }

    if (query.status && query.status !== 'all') {
      list = list.filter((item) => item.status === query.status);
    }

    list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const total = list.length;
    const page = parseInt(query.page, 10) || 1;
    const pageSize = parseInt(query.pageSize, 10) || 15;
    const startIndex = (page - 1) * pageSize;
    const items = list.slice(startIndex, startIndex + pageSize);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    };
  },

  getStats() {
    const total = auditLogs.length;
    const critical = auditLogs.filter(
      (l) => l.severity === 'CRITICAL' || l.severity === 'HIGH' || l.action.includes('DELETE')
    ).length;
    const oneDayAgo = Date.now() - 86400000;
    const todayCount = auditLogs.filter((l) => new Date(l.timestamp).getTime() > oneDayAgo).length;
    const admins = [...new Set(auditLogs.map((l) => l.performedBy).filter(Boolean))];

    return {
      totalLogs: total,
      criticalActions: critical,
      eventsToday: todayCount,
      activeAdmins: admins.length,
      lastEvent: auditLogs[0]?.timestamp || null
    };
  },

  verifyChainIntegrity(): { isValid: boolean; brokenAtId?: string; totalVerified: number } {
    for (let i = 0; i < auditLogs.length; i++) {
      const entry = auditLogs[i];
      const expectedPreviousHash = i === 0 ? GENESIS_HASH : auditLogs[i - 1].currentHash;
      if (entry.previousHash !== expectedPreviousHash) {
        return { isValid: false, brokenAtId: entry.id, totalVerified: i };
      }
      const recalculated = calculateEntryHash(entry.previousHash, entry);
      if (entry.currentHash !== recalculated) {
        return { isValid: false, brokenAtId: entry.id, totalVerified: i };
      }
    }
    return { isValid: true, totalVerified: auditLogs.length };
  }
};

