// ============================================================================
// satelliteOps.routes.ts - Endpoints de Operaciones Satélite y Auditoría SaaS
// ManageRequest (GET/POST), Approvals, Reportes Fiscales DGII 606 / 607
// ============================================================================

import { Router, Request, Response } from 'express';
import { auditService } from '../services/audit.service';
import { AuthenticatedRequest } from '../types';
import { dbService } from '../services/db.service';
import { sessionService } from '../services/session.service';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../middleware/auth';

const router = Router();

function extractAuthUser(req: Request): any {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.split(' ')[1];
      const decoded: any = jwt.verify(token, JWT_SECRET);
      return decoded;
    } catch (_) {}
  }
  return (req as any).user || null;
}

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

// ----------------------------------------------------------------------------
// 4. Recepción Rápida de Inventario / Entrada de Mercancía (Stock & Costo Promedio)
// PUT /product, PUT /products/:id, POST /warehouse-entry, POST /product/stock-entry
// ----------------------------------------------------------------------------
async function processStockEntry(req: Request, res: Response) {
  try {
    const user = extractAuthUser(req);
    const companyId = Number(req.body.companyId || user?.companyId || user?.CompanyId || 1);
    const userId = user?.id || user?.sub || 1;
    const warehouseId = req.body.warehouseId ? Number(req.body.warehouseId) : 1;
    const reference = req.body.reference || req.body.ncf || `ENT-${Date.now().toString().slice(-6)}`;
    const comment = req.body.notes || req.body.comment || req.body.description || 'Entrada rápida de inventario vía POS móvil';

    // Normalizar lista de ítems: soporta payload de 1 producto o array en items/details
    let itemsToProcess: Array<{ productId: number | string; quantity: number; cost?: number; unitCost?: number }> = [];

    if (Array.isArray(req.body.items) && req.body.items.length > 0) {
      itemsToProcess = req.body.items;
    } else if (Array.isArray(req.body.details) && req.body.details.length > 0) {
      itemsToProcess = req.body.details;
    } else {
      const pid = req.params.id || req.body.productId || req.body.id;
      if (!pid) {
        return res.status(400).json({ success: false, message: 'Se requiere productId o lista de items.' });
      }
      itemsToProcess = [{
        productId: pid,
        quantity: Number(req.body.quantity ?? req.body.receivedQuantity ?? req.body.stockToAdd ?? 0),
        cost: req.body.cost ?? req.body.unitCost ?? req.body.purchasePrice
      }];
    }

    const updatedResults = [];

    for (const item of itemsToProcess) {
      const pId = Number(item.productId);
      const receivedQty = Number(item.quantity || 0);

      // Obtener producto actual en DB
      const currentProd = await dbService.queryOne(
        `SELECT Id, Description, Stock, Cost, CompanyId 
         FROM dbo.Products 
         WHERE Id = @pId AND CompanyId = @companyId AND (IsDeleted = 0 OR IsDeleted IS NULL)`,
        { pId, companyId },
        'CuadreEnv'
      );

      if (!currentProd) {
        continue;
      }

      const currentStock = Number(currentProd.Stock || 0);
      const currentCost = Number(currentProd.Cost || 0);
      const unitCost = item.cost !== undefined && item.cost !== null 
        ? Number(item.cost) 
        : (item.unitCost !== undefined && item.unitCost !== null ? Number(item.unitCost) : currentCost);

      // Cálculo atómico de costo promedio ponderado
      let newCost = currentCost;
      if (receivedQty > 0) {
        if (currentStock > 0 && (currentStock + receivedQty) > 0) {
          newCost = ((currentStock * currentCost) + (receivedQty * unitCost)) / (currentStock + receivedQty);
          newCost = Math.round(newCost * 100) / 100;
        } else if (unitCost > 0) {
          newCost = unitCost;
        }
      }
      const newStock = currentStock + receivedQty;

      // Actualizar producto en dbo.Products
      await dbService.execute(
        `UPDATE dbo.Products 
         SET Stock = @newStock, Cost = @newCost, ModificationDate = GETDATE(), ModifiedBy = @userId 
         WHERE Id = @pId AND CompanyId = @companyId`,
        { newStock, newCost, userId: String(userId), pId, companyId },
        'CuadreEnv'
      );

      // Registrar movimiento de auditoría en dbo.InventoryMovements
      try {
        await dbService.execute(
          `INSERT INTO dbo.InventoryMovements 
            (CompanyId, Type, ProductId, Quantity, WarehouseId, PerformedByUserId, OccurredAt, Reference, Comment, BalanceStock, BalanceCost, CostUnit, CreationDate, Active, IsDeleted)
           VALUES 
            (@companyId, 1, @pId, @receivedQty, @warehouseId, @userId, GETDATE(), @reference, @comment, @newStock, @newCost, @unitCost, GETDATE(), 1, 0)`,
          {
            companyId,
            pId,
            receivedQty,
            warehouseId,
            userId: Number(userId) || 1,
            reference,
            comment,
            newStock,
            newCost,
            unitCost
          },
          'CuadreEnv'
        );
      } catch (_) {}

      // Actualizar dbo.Inventories si la tabla está en uso
      try {
        await dbService.execute(
          `IF EXISTS (SELECT 1 FROM dbo.Inventories WHERE ProductId = @pId AND CompanyId = @companyId)
             UPDATE dbo.Inventories SET Quantity = Quantity + @receivedQty, ModificationDate = GETDATE() WHERE ProductId = @pId AND CompanyId = @companyId
           ELSE
             INSERT INTO dbo.Inventories (ProductId, WarehouseId, Quantity, CompanyId, CreationDate, Active, IsDeleted) VALUES (@pId, @warehouseId, @newStock, @companyId, GETDATE(), 1, 0)`,
          { pId, companyId, receivedQty, warehouseId, newStock },
          'CuadreEnv'
        );
      } catch (_) {}

      const record = {
        productId: currentProd.Id,
        productName: currentProd.Description,
        previousStock: currentStock,
        receivedQuantity: receivedQty,
        newStock,
        previousCost: currentCost,
        unitCost,
        newCost
      };

      updatedResults.push(record);

      // Difundir en tiempo real a todas las PCs y terminales conectadas (SSE)
      sessionService.broadcastEvent('INVENTORY_UPDATED', {
        companyId,
        productId: currentProd.Id,
        productName: currentProd.Description,
        previousStock: currentStock,
        receivedQuantity: receivedQty,
        newStock,
        newCost,
        unitCost,
        source: 'MOBILE_POS_RECEIPT',
        timestamp: Date.now()
      });
    }

    res.json({
      success: true,
      message: `Entrada de mercancía registrada exitosamente (${updatedResults.length} producto(s) actualizados).`,
      data: updatedResults.length === 1 ? updatedResults[0] : updatedResults
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}

router.put('/product', processStockEntry);
router.put('/products/:id', processStockEntry);
router.post('/warehouse-entry', processStockEntry);
router.post('/warehouse-entries', processStockEntry);
router.post('/product/stock-entry', processStockEntry);
router.post('/products/stock-entry', processStockEntry);

// ----------------------------------------------------------------------------
// 5. Consulta de Ventas y Top Sellers
// GET /Sale, GET /sales/today, GET /sales
// ----------------------------------------------------------------------------
router.get(['/Sale', '/sales/today', '/sales', '/sales/summary'], async (req: Request, res: Response) => {
  try {
    const user = extractAuthUser(req);
    const companyId = Number(req.query.companyId || user?.companyId || user?.CompanyId || 1);
    const isTodayOnly = req.path.includes('today') || req.query.today === 'true';

    let salesQuery = `
      SELECT 
        s.Id,
        s.CustomerId,
        s.Total,
        s.PaidAmount,
        s.Status,
        s.PaymentType,
        s.PaymentMethod,
        s.CashRegisterId,
        s.CashSessionId,
        s.CompanyId,
        s.CreationDate,
        s.Date,
        s.InvoiceFolio,
        s.Discount,
        s.Tax,
        s.SubTotal,
        s.Notes,
        s.OriginChannel
      FROM dbo.Sales s
      WHERE s.CompanyId = @companyId
        AND (s.IsDeleted = 0 OR s.IsDeleted IS NULL)
    `;

    if (isTodayOnly) {
      salesQuery += ` AND CAST(s.CreationDate AS DATE) = CAST(GETDATE() AS DATE)`;
    }

    salesQuery += ` ORDER BY s.Id DESC`;

    const sales = await dbService.query(salesQuery, { companyId }, 'CuadreEnv');

    // Consultar todos los detalles de estas ventas con join a productos para costos y nombres
    const saleIds = sales.map((s: any) => s.Id);
    let details: any[] = [];

    if (saleIds.length > 0) {
      details = await dbService.query(
        `SELECT 
           sd.Id,
           sd.SaleId,
           sd.ProductId,
           sd.Quantity,
           sd.UnitPrice,
           sd.Discount,
           sd.Tax,
           p.Description as ProductName,
           p.Cost as ProductCost
         FROM dbo.SaleDetails sd
         LEFT JOIN dbo.Products p ON p.Id = sd.ProductId
         WHERE sd.SaleId IN (${saleIds.join(',')})
           AND (sd.IsDeleted = 0 OR sd.IsDeleted IS NULL)`,
        {},
        'CuadreEnv'
      );
    }

    // Mapear detalles por SaleId
    const detailsBySaleId = new Map<string, any[]>();
    for (const d of details) {
      const sId = String(d.SaleId);
      if (!detailsBySaleId.has(sId)) {
        detailsBySaleId.set(sId, []);
      }
      const qty = Number(d.Quantity || 0);
      const unitPrice = Number(d.UnitPrice || 0);
      const discount = Number(d.Discount || 0);
      const tax = Number(d.Tax || 0);
      const total = (qty * unitPrice) - discount + tax;
      const cost = Number(d.ProductCost || 0);
      const profit = (unitPrice - cost) * qty;

      detailsBySaleId.get(sId)!.push({
        id: d.Id,
        productId: d.ProductId,
        productName: d.ProductName || `Producto #${d.ProductId}`,
        quantity: qty,
        unitPrice,
        discount,
        tax,
        total,
        cost,
        profit
      });
    }

    const salesWithDetails = sales.map((s: any) => ({
      ...s,
      details: detailsBySaleId.get(String(s.Id)) || [],
      items: detailsBySaleId.get(String(s.Id)) || []
    }));

    // Calcular Top 5 Sellers (rentabilidad y más vendidos)
    const productStats = new Map<number | string, { productId: any; name: string; quantity: number; revenue: number; profit: number }>();
    for (const d of details) {
      const pid = d.ProductId;
      const name = d.ProductName || `Producto #${pid}`;
      const existing = productStats.get(pid) || {
        productId: pid,
        name,
        quantity: 0,
        revenue: 0,
        profit: 0
      };
      const qty = Number(d.Quantity || 0);
      const unitPrice = Number(d.UnitPrice || 0);
      const cost = Number(d.ProductCost || 0);
      const total = (qty * unitPrice) - Number(d.Discount || 0) + Number(d.Tax || 0);
      const profit = (unitPrice - cost) * qty;

      existing.quantity += qty;
      existing.revenue += total;
      existing.profit += profit;
      productStats.set(pid, existing);
    }

    const topSellers = Array.from(productStats.values())
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
      .slice(0, 5)
      .map(item => ({
        ...item,
        revenue: Math.round(item.revenue * 100) / 100,
        profit: Math.round(item.profit * 100) / 100
      }));

    const totalRevenue = sales.reduce((sum: number, s: any) => sum + Number(s.Total || 0), 0);

    res.json({
      success: true,
      totalSales: sales.length,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      topSellers,
      data: salesWithDetails
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ----------------------------------------------------------------------------
// 6. Facturación POS con Validación Estricta de Stock Negativo y Pagos Auditados
// POST /cash-register/sale, POST /sales, POST /Sale
// ----------------------------------------------------------------------------
router.post(['/cash-register/sale', '/sales', '/Sale'], async (req: Request, res: Response) => {
  try {
    const user = extractAuthUser(req);
    const companyId = Number(req.body.companyId || user?.companyId || user?.CompanyId || 1);
    const userId = user?.id || user?.sub || 1;
    const customerId = req.body.customerId ? Number(req.body.customerId) : null;
    const cashRegisterId = req.body.cashRegisterId ? Number(req.body.cashRegisterId) : null;
    const cashSessionId = req.body.cashSessionId ? Number(req.body.cashSessionId) : null;

    // Métodos de pago aceptados: 'Efectivo', 'Tarjeta', 'Transferencia', 'Crédito'
    const rawPayment = req.body.paymentType || req.body.paymentMethod || 'Efectivo';
    let paymentMethodName = 'Efectivo';
    let paymentTypeInt = 0; // 0 = Efectivo, 1 = Tarjeta, 2 = Transferencia, 3 = Crédito

    if (typeof rawPayment === 'number') {
      paymentTypeInt = rawPayment;
      paymentMethodName = ['Efectivo', 'Tarjeta', 'Transferencia', 'Crédito'][paymentTypeInt] || 'Efectivo';
    } else {
      const norm = String(rawPayment).trim().toLowerCase();
      if (norm.includes('tarjeta') || norm.includes('card')) {
        paymentTypeInt = 1;
        paymentMethodName = 'Tarjeta';
      } else if (norm.includes('transf') || norm.includes('wire')) {
        paymentTypeInt = 2;
        paymentMethodName = 'Transferencia';
      } else if (norm.includes('cred') || norm.includes('fiado')) {
        paymentTypeInt = 3;
        paymentMethodName = 'Crédito';
      } else {
        paymentTypeInt = 0;
        paymentMethodName = 'Efectivo';
      }
    }

    const items = Array.isArray(req.body.items) ? req.body.items : (Array.isArray(req.body.details) ? req.body.details : []);
    if (items.length === 0) {
      return res.status(400).json({ success: false, message: 'La venta debe contener al menos un producto o servicio.' });
    }

    // 1. REGLA ESTRICTA: Validar Stock Negativo según dbo.CompanySettings.AllowNegativeStock
    const companySetting = await dbService.queryOne(
      `SELECT TOP 1 AllowNegativeStock FROM dbo.CompanySettings WHERE CompanyId = @companyId`,
      { companyId },
      'CuadreEnv'
    );
    const allowNegativeStock = companySetting?.AllowNegativeStock === true || companySetting?.AllowNegativeStock === 1;

    for (const item of items) {
      const pId = Number(item.productId || item.id);
      const reqQty = Number(item.quantity || 1);

      const prod = await dbService.queryOne(
        `SELECT Id, Description, Stock, Cost, IsService, InvoiceWithoutStock 
         FROM dbo.Products 
         WHERE Id = @pId AND CompanyId = @companyId`,
        { pId, companyId },
        'CuadreEnv'
      );

      if (!prod) {
        return res.status(404).json({
          success: false,
          errorCode: 'PRODUCT_NOT_FOUND',
          message: `Producto con ID ${pId} no encontrado en la empresa.`
        });
      }

      const isService = !!prod.IsService;
      const currentStock = Number(prod.Stock || 0);

      if (!allowNegativeStock && !isService) {
        if (currentStock <= 0 || (currentStock - reqQty) < 0) {
          return res.status(400).json({
            success: false,
            errorCode: 'STOCK_INSUFFICIENT',
            message: `No se puede facturar "${prod.Description}". Stock insuficiente (${currentStock} disponible(s), ${reqQty} requerido(s)) y la empresa no permite stock negativo.`,
            productId: pId,
            productName: prod.Description,
            availableStock: currentStock,
            requestedQuantity: reqQty
          });
        }
      }
    }

    // 2. Calcular montos y cambio
    let subTotal = 0;
    let totalTax = 0;
    const totalDiscount = Number(req.body.discount || 0);

    for (const item of items) {
      const q = Number(item.quantity || 1);
      const up = Number(item.unitPrice || item.price || 0);
      subTotal += (q * up);
      totalTax += Number(item.tax || 0);
    }

    const total = Math.max(0, subTotal - totalDiscount + totalTax);
    const amountReceived = Number(req.body.amountReceived ?? req.body.paidAmount ?? total);
    const change = Math.max(0, Math.round((amountReceived - total) * 100) / 100);
    const paidAmount = paymentMethodName === 'Crédito' ? Number(req.body.paidAmount || 0) : Math.min(amountReceived, total);

    const invoiceFolio = req.body.invoiceFolio || `B020000${String(Date.now()).slice(-6)}`;
    const notes = req.body.notes || 'Facturación POS';
    const userIdStr = String(userId || 'system');

    // 3. Insertar Venta en dbo.Sales
    const saleInsertResult = await dbService.query(
      `INSERT INTO dbo.Sales (
         CustomerId, Total, PaidAmount, Status, PaymentType, PaymentMethod,
         CashRegisterId, CashSessionId, CompanyId, CreationDate, Date,
         InvoiceFolio, SubTotal, Tax, LegalTip, TaxRate, TaxWithheld, VoucherType,
         Discount, Notes, OriginChannel, Active, IsDeleted, CreateBy, ModifiedBy
       )
       OUTPUT INSERTED.Id
       VALUES (
         @customerId, @total, @paidAmount, 1, @paymentTypeInt, @paymentTypeInt,
         @cashRegisterId, @cashSessionId, @companyId, GETDATE(), GETDATE(),
         @invoiceFolio, @subTotal, @totalTax, 0, 0, 0, 2,
         @totalDiscount, @notes, 2, 1, 0, @userIdStr, @userIdStr
       )`,
      {
        customerId,
        total,
        paidAmount,
        paymentTypeInt,
        cashRegisterId,
        cashSessionId,
        companyId,
        invoiceFolio,
        subTotal,
        totalTax,
        totalDiscount,
        notes,
        userIdStr
      },
      'CuadreEnv'
    );

    const saleId = saleInsertResult[0]?.Id;

    // 4. Insertar Detalles y Descontar Stock
    const processedDetails = [];
    for (const item of items) {
      const pId = Number(item.productId || item.id);
      const q = Number(item.quantity || 1);
      const up = Number(item.unitPrice || item.price || 0);
      const itemDisc = Number(item.discount || 0);
      const itemTax = Number(item.tax || 0);

      await dbService.execute(
        `INSERT INTO dbo.SaleDetails (
           SaleId, ProductId, Quantity, UnitPrice, Discount, Tax, CreationDate, Active, IsDeleted, CreateBy, ModifiedBy
         )
         VALUES (
           @saleId, @pId, @q, @up, @itemDisc, @itemTax, GETDATE(), 1, 0, @userIdStr, @userIdStr
         );
         
         UPDATE dbo.Products 
         SET Stock = Stock - @q, ModificationDate = GETDATE() 
         WHERE Id = @pId AND CompanyId = @companyId AND (IsService = 0 OR IsService IS NULL);`,
        { saleId, pId, q, up, itemDisc, itemTax, companyId, userIdStr },
        'CuadreEnv'
      );

      processedDetails.push({
        saleId,
        productId: pId,
        productName: item.productName || item.description || `Producto #${pId}`,
        quantity: q,
        unitPrice: up,
        discount: itemDisc,
        tax: itemTax,
        total: (q * up) - itemDisc + itemTax
      });
    }

    // 5. Auditoría Fiscal de Caja (dbo.CashMovements) si el pago fue en Efectivo
    if (paymentMethodName === 'Efectivo' && paidAmount > 0 && cashRegisterId) {
      try {
        await dbService.execute(
          `INSERT INTO dbo.CashMovements (
             CashRegisterId, CashSessionId, CompanyId, Amount, Type, Description, Reason, CreationDate, RecordedAt, Active, IsDeleted, CreateBy, ModifiedBy
           )
           VALUES (
             @cashRegisterId, @cashSessionId, @companyId, @paidAmount, 1, @desc, 'VENTA_POS', GETDATE(), GETDATE(), 1, 0, @userIdStr, @userIdStr
           );
           
           UPDATE dbo.CashRegisters 
           SET ExpectedAmount = ISNULL(ExpectedAmount, 0) + @paidAmount 
           WHERE Id = @cashRegisterId AND CompanyId = @companyId AND (IsImmutable = 0 OR IsImmutable IS NULL) AND (IsOpen = 1 OR Status = 1);`,
          {
            cashRegisterId,
            cashSessionId,
            companyId,
            paidAmount,
            desc: `Cobro Venta Factura ${invoiceFolio}`,
            userIdStr
          },
          'CuadreEnv'
        );
      } catch (_) {}
    }

    // 6. Propagación en Tiempo Real vía SSE
    sessionService.broadcastEvent('SALE_COMPLETED', {
      companyId,
      saleId,
      invoiceFolio,
      total,
      paidAmount,
      amountReceived,
      change,
      paymentMethod: paymentMethodName,
      itemsCount: items.length,
      timestamp: Date.now()
    });

    sessionService.broadcastEvent('INVENTORY_UPDATED', {
      companyId,
      reason: 'SALE_DEDUCTION',
      saleId,
      timestamp: Date.now()
    });

    res.status(201).json({
      success: true,
      message: 'Venta registrada y facturada exitosamente.',
      saleId,
      invoiceFolio,
      total,
      subTotal,
      tax: totalTax,
      discount: totalDiscount,
      paidAmount,
      amountReceived,
      change,
      paymentMethod: paymentMethodName,
      details: processedDetails
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ----------------------------------------------------------------------------
// 7. Registro de Movimientos de Caja (Entrada / Salida de Efectivo)
// POST /CashMovement, POST /cash-movement
// ----------------------------------------------------------------------------
router.post(['/CashMovement', '/cash-movement'], async (req: Request, res: Response) => {
  try {
    const user = extractAuthUser(req);
    const companyId = Number(req.body.companyId || user?.companyId || user?.CompanyId || 1);
    const userId = user?.id || user?.sub || 1;
    const userIdStr = String(userId || 'system');
    const cashRegisterId = req.body.cashRegisterId ? Number(req.body.cashRegisterId) : null;
    const cashSessionId = req.body.cashSessionId ? Number(req.body.cashSessionId) : null;
    const amount = Number(req.body.amount || 0);

    if (!cashRegisterId) {
      return res.status(400).json({ success: false, message: 'cashRegisterId es obligatorio para registrar un movimiento de caja.' });
    }

    if (amount <= 0) {
      return res.status(400).json({ success: false, message: 'El monto del movimiento debe ser mayor a cero.' });
    }

    // Validar estado de la caja registradora en la base de datos
    const targetRegister = await dbService.queryOne(
      `SELECT Id, IsOpen, Status, IsImmutable, ExpectedAmount 
       FROM dbo.CashRegisters 
       WHERE Id = @cashRegisterId AND CompanyId = @companyId`,
      { cashRegisterId, companyId },
      'CuadreEnv'
    );

    if (!targetRegister) {
      return res.status(404).json({ success: false, message: `Caja registradora con ID ${cashRegisterId} no encontrada en la empresa.` });
    }

    if (targetRegister.IsImmutable || targetRegister.IsOpen === false || targetRegister.Status === 2) {
      return res.status(400).json({
        success: false,
        errorCode: 'CASH_REGISTER_CLOSED',
        message: `La caja registradora #${cashRegisterId} se encuentra cerrada o inmutable. Debe abrir un nuevo turno de caja para registrar movimientos de efectivo.`
      });
    }

    // Tipo: 1 = Ingreso / Entrada, 2 = Egreso / Salida / Retiro
    const rawType = req.body.type || req.body.movementType || 'Ingreso';
    let typeInt = 1;
    let typeName = 'Ingreso';

    if (typeof rawType === 'number') {
      typeInt = rawType === 2 ? 2 : 1;
      typeName = typeInt === 2 ? 'Egreso' : 'Ingreso';
    } else {
      const norm = String(rawType).trim().toLowerCase();
      if (norm.includes('egreso') || norm.includes('salida') || norm.includes('retiro') || norm.includes('gasto')) {
        typeInt = 2;
        typeName = 'Egreso';
      } else {
        typeInt = 1;
        typeName = 'Ingreso';
      }
    }

    const description = req.body.description || (typeInt === 1 ? 'Entrada de efectivo a caja' : 'Retiro de efectivo de caja');
    const reason = req.body.reason || (typeInt === 1 ? 'APORTE_SENCILLO' : 'GASTO_OPERATIVO');

    const result = await dbService.query(
      `INSERT INTO dbo.CashMovements (
         CashRegisterId, CashSessionId, CompanyId, Amount, Type, Description, Reason, CreationDate, RecordedAt, Active, IsDeleted, CreateBy, ModifiedBy
       )
       OUTPUT INSERTED.Id
       VALUES (
         @cashRegisterId, @cashSessionId, @companyId, @amount, @typeInt, @description, @reason, GETDATE(), GETDATE(), 1, 0, @userIdStr, @userIdStr
       );
       
       UPDATE dbo.CashRegisters 
       SET ExpectedAmount = ISNULL(ExpectedAmount, 0) + (${typeInt === 1 ? '@amount' : '-@amount'})
       WHERE Id = @cashRegisterId AND CompanyId = @companyId AND (IsImmutable = 0 OR IsImmutable IS NULL);`,
      {
        cashRegisterId,
        cashSessionId,
        companyId,
        amount,
        typeInt,
        description,
        reason,
        userIdStr
      },
      'CuadreEnv'
    );

    const movementId = result[0]?.Id;
    const updatedReg = await dbService.queryOne(
      `SELECT ExpectedAmount FROM dbo.CashRegisters WHERE Id = @cashRegisterId`,
      { cashRegisterId },
      'CuadreEnv'
    );
    const newExpectedAmount = updatedReg?.ExpectedAmount !== undefined ? Number(updatedReg.ExpectedAmount) : null;

    sessionService.broadcastEvent('CASH_MOVEMENT_RECORDED', {
      companyId,
      movementId,
      cashRegisterId,
      cashSessionId,
      type: typeName,
      amount,
      newExpectedAmount,
      timestamp: Date.now()
    });

    res.status(201).json({
      success: true,
      message: `Movimiento de caja (${typeName}) registrado exitosamente.`,
      movementId,
      cashRegisterId,
      cashSessionId,
      type: typeName,
      amount,
      expectedAmount: newExpectedAmount
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
