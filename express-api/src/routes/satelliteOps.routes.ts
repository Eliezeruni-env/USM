// ============================================================================
// satelliteOps.routes.ts - Endpoints de Operaciones Satélite y Auditoría SaaS
// ManageRequest (GET/POST), Approvals, Reportes Fiscales DGII 606 / 607
// ============================================================================

import { Router, Request, Response } from 'express';
import { auditService } from '../services/audit.service';
import { AuthenticatedRequest } from '../types';

const router = Router();

// ----------------------------------------------------------------------------
// 1. ManageRequest (Solicitudes de Auditoría de Almacén e Inventario)
// ----------------------------------------------------------------------------
interface ManageRequestItem {
  id: number;
  companyId: number;
  companyName: string;
  requesterName: string;
  requesterEmail: string;
  moduleCode: string;
  requestType: string;
  description: string;
  statusId: number; // 1 = Pendiente, 2 = Aprobada, 3 = Rechazada
  statusName: string;
  createdAt: string;
  approvedAt?: string;
  approvedBy?: string;
}

let manageRequestsStore: ManageRequestItem[] = [
  {
    id: 1,
    companyId: 1,
    companyName: 'CuadreEnv, SRL',
    requesterName: 'Wendy Ferreira',
    requesterEmail: 'wendy@cuadreenv.com',
    moduleCode: 'inventory',
    requestType: 'AJUSTE_STOCK_MERMA',
    description: 'Ajuste de inventario por rotura de 3 unidades en Almacén Central',
    statusId: 1,
    statusName: 'Pendiente',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
  },
  {
    id: 2,
    companyId: 1,
    companyName: 'CuadreEnv, SRL',
    requesterName: 'Pedro Cajero',
    requesterEmail: 'cajero.noche@empresa.com',
    moduleCode: 'cashregister',
    requestType: 'AJUSTE_DESCUADRE_EFECTIVO',
    description: 'Solicitud de justificación de descuadre de RD$ 250 en turno nocturno',
    statusId: 1,
    statusName: 'Pendiente',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
  },
  {
    id: 3,
    companyId: 1,
    companyName: 'CuadreEnv, SRL',
    requesterName: 'Carlos Gómez',
    requesterEmail: 'carlos@cuadreenv.com',
    moduleCode: 'sales',
    requestType: 'ANULACION_VENTA_MAYORISTA',
    description: 'Anulación de orden mayorista por error en número de RNC de cliente',
    statusId: 2,
    statusName: 'Aprobada',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    approvedAt: new Date(Date.now() - 72000000).toISOString(),
    approvedBy: 'Admin Principal'
  }
];

let nextManageRequestId = 4;

// GET /v1/ManageRequest - Habilitado verbo GET para listar solicitudes
router.get('/ManageRequest', (req: Request, res: Response) => {
  const { statusId, companyId } = req.query;
  let items = [...manageRequestsStore];

  if (statusId !== undefined && statusId !== '') {
    const sId = Number(statusId);
    items = items.filter(r => r.statusId === sId);
  }

  if (companyId !== undefined && companyId !== '') {
    const cId = Number(companyId);
    items = items.filter(r => r.companyId === cId);
  }

  res.json({
    success: true,
    total: items.length,
    data: items
  });
});

// POST /v1/ManageRequest - Crear solicitud
router.post('/ManageRequest', (req: AuthenticatedRequest, res: Response) => {
  const { moduleCode, requestType, description, companyId, requesterName, requesterEmail } = req.body;
  const newReq: ManageRequestItem = {
    id: nextManageRequestId++,
    companyId: Number(companyId || req.user?.companyId || 1),
    companyName: req.user?.companyName || 'CuadreEnv, SRL',
    requesterName: requesterName || req.user?.name || req.user?.fullName || 'Colaborador',
    requesterEmail: requesterEmail || req.user?.email || 'empleado@cuadreenv.com',
    moduleCode: moduleCode || 'inventory',
    requestType: requestType || 'SOLICITUD_AUDITORIA',
    description: description || 'Solicitud de autorización para movimiento sensible',
    statusId: 1,
    statusName: 'Pendiente',
    createdAt: new Date().toISOString()
  };

  manageRequestsStore.unshift(newReq);

  auditService.log({
    action: 'CREATE_MANAGE_REQUEST',
    actionLabel: 'Creación de Solicitud de Auditoría',
    entityType: 'SECURITY',
    entityId: `REQ-${newReq.id}`,
    description: `Solicitud de ${newReq.requestType} en módulo ${newReq.moduleCode}: ${newReq.description}`,
    performedBy: newReq.requesterName,
    userEmail: newReq.requesterEmail,
    severity: 'MEDIUM',
    details: { requestId: newReq.id, requestType: newReq.requestType, moduleCode: newReq.moduleCode }
  });

  res.status(201).json({
    success: true,
    message: 'Solicitud registrada correctamente.',
    data: newReq
  });
});

// ----------------------------------------------------------------------------
// 2. Approvals (Bandeja de Aprobaciones de Supervisor)
// ----------------------------------------------------------------------------
interface ApprovalItem {
  id: number;
  companyId: number;
  title: string;
  type: string;
  requestedBy: string;
  requesterEmail: string;
  amount?: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reason: string;
  resolutionComment?: string;
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

let approvalsStore: ApprovalItem[] = [
  {
    id: 101,
    companyId: 1,
    title: 'Anulación de Factura con NCF B0100004921',
    type: 'INVOICE_VOID',
    requestedBy: 'Wendy Ferreira (Cajero)',
    requesterEmail: 'wendy@cuadreenv.com',
    amount: 14500.00,
    status: 'PENDING',
    reason: 'Cliente cambió forma de pago de crédito a contado luego de timbrar e-CF',
    createdAt: new Date(Date.now() - 7200000).toISOString()
  },
  {
    id: 102,
    companyId: 1,
    title: 'Ajuste de Arqueo Ciego en Turno #42',
    type: 'CASH_DISCREPANCY_OVERRIDE',
    requestedBy: 'Pedro Cajero (Cajero Turno Noche)',
    requesterEmail: 'cajero.noche@empresa.com',
    amount: 350.00,
    status: 'PENDING',
    reason: 'Sobrante en moneda fraccionaria justificado por propinas colectivas',
    createdAt: new Date(Date.now() - 3600000).toISOString()
  }
];

// GET /v1/approvals - Listar solicitudes pendientes
router.get('/approvals', (req: Request, res: Response) => {
  const { status, companyId } = req.query;
  let items = [...approvalsStore];

  if (status) {
    items = items.filter(a => a.status.toLowerCase() === String(status).toLowerCase());
  }
  if (companyId) {
    items = items.filter(a => a.companyId === Number(companyId));
  }

  res.json({
    success: true,
    total: items.length,
    data: items
  });
});

// POST /v1/approvals/:id/approve - Aprobar solicitud
router.post('/approvals/:id/approve', (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const approval = approvalsStore.find(a => a.id === id);

  if (!approval) {
    return res.status(404).json({ success: false, message: 'Solicitud no encontrada.' });
  }

  approval.status = 'APPROVED';
  approval.resolvedAt = new Date().toISOString();
  approval.resolvedBy = req.user?.name || req.user?.fullName || 'Supervisor General';
  approval.resolutionComment = req.body?.comment || 'Aprobado satisfactoriamente por supervisor';

  auditService.log({
    action: 'APPROVE_REQUEST',
    actionLabel: 'Aprobación de Solicitud Crítica',
    entityType: 'SECURITY',
    entityId: `APP-${approval.id}`,
    description: `Solicitud "${approval.title}" (${approval.type}) aprobada por ${approval.resolvedBy}`,
    performedBy: approval.resolvedBy,
    userEmail: req.user?.email || 'admin@cuadreenv.com',
    severity: 'HIGH',
    details: { approvalId: approval.id, type: approval.type, comment: approval.resolutionComment }
  });

  res.json({
    success: true,
    message: 'Solicitud aprobada exitosamente.',
    data: approval
  });
});

// POST /v1/approvals/:id/reject - Rechazar solicitud
router.post('/approvals/:id/reject', (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const approval = approvalsStore.find(a => a.id === id);

  if (!approval) {
    return res.status(404).json({ success: false, message: 'Solicitud no encontrada.' });
  }

  const justification = req.body?.justification || req.body?.reason || req.body?.comment;
  if (!justification) {
    return res.status(400).json({ success: false, message: 'La justificación del rechazo es obligatoria.' });
  }

  approval.status = 'REJECTED';
  approval.resolvedAt = new Date().toISOString();
  approval.resolvedBy = req.user?.name || req.user?.fullName || 'Supervisor General';
  approval.resolutionComment = justification;

  auditService.log({
    action: 'REJECT_REQUEST',
    actionLabel: 'Rechazo de Solicitud Crítica',
    entityType: 'SECURITY',
    entityId: `APP-${approval.id}`,
    description: `Solicitud "${approval.title}" rechazada: ${justification}`,
    performedBy: approval.resolvedBy,
    userEmail: req.user?.email || 'admin@cuadreenv.com',
    severity: 'MEDIUM',
    details: { approvalId: approval.id, justification }
  });

  res.json({
    success: true,
    message: 'Solicitud rechazada.',
    data: approval
  });
});

// ----------------------------------------------------------------------------
// 3. Reportes Fiscales DGII 606 y 607
// ----------------------------------------------------------------------------

// GET /v1/dgii/606?year={year}&month={month} - Compras y Retenciones
router.get('/dgii/606', (req: Request, res: Response) => {
  const year = req.query.year || '2026';
  const month = String(req.query.month || '10').padStart(2, '0');
  const period = `${year}${month}`;

  const records = [
    {
      rnc: '1-01-00001-1',
      supplierName: 'Distribuidora Mayorista Dominicana, SRL',
      ncf: 'B0100001245',
      invoiceDate: `${year}-${month}-05`,
      paymentDate: `${year}-${month}-06`,
      totalService: 0.00,
      totalGoods: 45000.00,
      totalInvoiced: 45000.00,
      itbisBilled: 8100.00,
      itbisRetained: 0.00,
      isrRetained: 0.00,
      costType: '02 - Gastos de Trabajo, Suministros y Servicios'
    },
    {
      rnc: '1-30-22222-2',
      supplierName: 'Papelería e Impresiones del Caribe, EIRL',
      ncf: 'B0100002190',
      invoiceDate: `${year}-${month}-12`,
      paymentDate: `${year}-${month}-12`,
      totalService: 12000.00,
      totalGoods: 0.00,
      totalInvoiced: 12000.00,
      itbisBilled: 2160.00,
      itbisRetained: 2160.00,
      isrRetained: 1200.00,
      costType: '01 - Gastos de Personal'
    }
  ];

  const totalAmount = records.reduce((s, r) => s + r.totalInvoiced, 0);
  const totalItbis = records.reduce((s, r) => s + r.itbisBilled, 0);

  res.json({
    period,
    reportType: '606',
    totalRecords: records.length,
    totalAmount,
    totalItbis,
    records
  });
});

// GET /v1/dgii/607?year={year}&month={month} - Ventas e Ingresos
router.get('/dgii/607', (req: Request, res: Response) => {
  const year = req.query.year || '2026';
  const month = String(req.query.month || '10').padStart(2, '0');
  const period = `${year}${month}`;

  const records = [
    {
      rncOrCedula: '1-30-12345-6',
      documentType: '1 - RNC',
      customerName: 'Comercializadora San Pedro, SRL',
      ncf: 'B0100004501',
      modifiedNcf: null,
      incomeType: '01 - Ingresos por Operaciones (No Financieros)',
      invoiceDate: `${year}-${month}-02`,
      totalInvoiced: 85000.00,
      itbisBilled: 15300.00,
      itbisRetainedByThirdParty: 0.00,
      isrRetainedByThirdParty: 0.00,
      cashPayment: 0.00,
      electronicPayment: 85000.00,
      creditPayment: 0.00
    },
    {
      rncOrCedula: '402-0000000-1',
      documentType: '2 - Cédula',
      customerName: 'Juan Alberto Pérez',
      ncf: 'B0200008920',
      modifiedNcf: null,
      incomeType: '01 - Ingresos por Operaciones (No Financieros)',
      invoiceDate: `${year}-${month}-10`,
      totalInvoiced: 69200.00,
      itbisBilled: 12456.00,
      itbisRetainedByThirdParty: 0.00,
      isrRetainedByThirdParty: 0.00,
      cashPayment: 30000.00,
      electronicPayment: 39200.00,
      creditPayment: 0.00
    }
  ];

  const totalAmount = records.reduce((s, r) => s + r.totalInvoiced, 0);
  const totalItbis = records.reduce((s, r) => s + r.itbisBilled, 0);

  res.json({
    period,
    reportType: '607',
    totalRecords: records.length,
    totalAmount,
    totalItbis,
    records
  });
});

export default router;
