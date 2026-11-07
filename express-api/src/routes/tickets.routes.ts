import { Router, Request, Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { emailService } from '../services/email.service';
import { getDbPool } from '../services/db.service';
import { logger } from '../utils/logger';

const router = Router();

// Función auxiliar para formatear una fila de "Leads" al formato LeadItem del frontend
function mapLeadRow(row: any) {
  let modules: string[] = [];
  if (Array.isArray(row.Modules)) {
    modules = row.Modules;
  } else if (typeof row.Modules === 'string') {
    try {
      modules = JSON.parse(row.Modules);
    } catch {
      modules = [];
    }
  }

  let utm: any = null;
  if (row.Utm) {
    if (typeof row.Utm === 'object') {
      utm = row.Utm;
    } else if (typeof row.Utm === 'string') {
      try {
        utm = JSON.parse(row.Utm);
      } catch {
        utm = null;
      }
    }
  }

  return {
    id: row.Id,
    createdAt: row.CreatedAt ? new Date(row.CreatedAt).toISOString() : new Date().toISOString(),
    updatedAt: row.UpdatedAt ? new Date(row.UpdatedAt).toISOString() : (row.CreatedAt ? new Date(row.CreatedAt).toISOString() : new Date().toISOString()),
    status: (row.Status || 'new').toLowerCase(),
    fullName: row.FullName || '',
    email: row.Email || '',
    phone: row.Phone || '',
    jobRole: row.JobRole || null,
    companyName: row.CompanyName || '',
    rnc: row.Rnc || null,
    businessType: row.BusinessType || 'retail',
    branches: row.Branches || null,
    registers: row.Registers || null,
    city: row.City || null,
    modules,
    currentSystem: row.CurrentSystem || null,
    timeline: row.Timeline || null,
    contactPref: row.ContactPref || 'whatsapp',
    message: row.Message || null,
    notes: row.Notes || null,
    assignedTo: row.AssignedTo || null,
    source: row.Source || 'landing',
    utm,
    hasUserAccount: row.has_user_account || false,
  };
}

// GET /api/tickets/stats - Métricas consolidadas de tickets / prospectos desde la tabla "Leads"
router.get('/stats', async (_req: Request, res: Response) => {
  try {
    const pool = await getDbPool();

    // Métricas por estado y totales considerando usuarios ya convertidos en clientes
    const statsQuery = `
      SELECT 
        COUNT(*)::int AS "total",
        COUNT(*) FILTER (WHERE l."CreatedAt" >= NOW() - INTERVAL '7 days')::int AS "last7Days",
        COUNT(*) FILTER (WHERE u."Id" IS NULL AND (LOWER(l."Status") = 'new' OR l."Status" IS NULL))::int AS "new",
        COUNT(*) FILTER (WHERE u."Id" IS NULL AND LOWER(l."Status") = 'contacted')::int AS "contacted",
        COUNT(*) FILTER (WHERE u."Id" IS NULL AND LOWER(l."Status") = 'qualified')::int AS "qualified",
        COUNT(*) FILTER (WHERE u."Id" IS NULL AND LOWER(l."Status") = 'proposal')::int AS "proposal",
        COUNT(*) FILTER (WHERE u."Id" IS NOT NULL OR LOWER(l."Status") = 'won')::int AS "won",
        COUNT(*) FILTER (WHERE u."Id" IS NULL AND LOWER(l."Status") = 'lost')::int AS "lost"
      FROM "Leads" l
      LEFT JOIN "Users" u ON LOWER(u."Email") = LOWER(l."Email") AND u."IsDeleted" = false;
    `;
    const statsRes = await pool.query(statsQuery);
    const row = statsRes.rows[0] || {};

    // Agrupación por tipo de negocio
    const bizQuery = `
      SELECT 
        COALESCE("BusinessType", 'Otro') AS "type",
        COUNT(*)::int AS "count"
      FROM "Leads"
      GROUP BY "BusinessType"
      ORDER BY "count" DESC;
    `;
    const bizRes = await pool.query(bizQuery);

    return res.json({
      total: row.total || 0,
      last7Days: row.last7Days || 0,
      byStatus: {
        new: row.new || 0,
        contacted: row.contacted || 0,
        qualified: row.qualified || 0,
        proposal: row.proposal || 0,
        won: row.won || 0,
        lost: row.lost || 0,
      },
      byBusinessType: bizRes.rows.map(b => ({
        type: b.type,
        count: Number(b.count) || 0,
      })),
    });
  } catch (err: any) {
    logger.error({ err: err.message }, '[Tickets] Error al calcular estadísticas de leads');
    return res.status(500).json({ message: err.message });
  }
});

// GET /api/tickets - Listado de prospectos / tickets
router.get('/', async (req: Request, res: Response) => {
  const { status, search, q, businessType, page, pageSize, includeWon, excludeWon } = req.query;
  const isExplicitWon = status === 'won';
  const isSpecificStatus = status && status !== 'all';
  const shouldExcludeWon = excludeWon === 'true' || (!isExplicitWon && (!isSpecificStatus || status === 'all') && includeWon !== 'true');

  try {
    const pool = await getDbPool();

    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    // Filtrado por estado
    if (isExplicitWon) {
      conditions.push(`(LOWER(l."Status") = 'won' OR u."Id" IS NOT NULL)`);
    } else if (isSpecificStatus) {
      conditions.push(`LOWER(l."Status") = $${paramIndex++} AND u."Id" IS NULL`);
      values.push(String(status).toLowerCase());
    } else if (shouldExcludeWon) {
      // Excluir prospectos ya ganados (clientes) o que ya tengan cuenta de usuario creada
      conditions.push(`LOWER(COALESCE(l."Status", 'new')) != 'won' AND u."Id" IS NULL`);
    }

    // Filtrado por tipo de negocio
    if (businessType && businessType !== 'all') {
      conditions.push(`LOWER(l."BusinessType") = $${paramIndex++}`);
      values.push(String(businessType).toLowerCase());
    }

    // Búsqueda por texto (nombre, email, empresa, teléfono)
    const searchTerm = (search || q) as string | undefined;
    if (searchTerm && searchTerm.trim()) {
      const term = `%${searchTerm.trim()}%`;
      conditions.push(`(
        l."FullName" ILIKE $${paramIndex} OR
        l."Email" ILIKE $${paramIndex} OR
        l."CompanyName" ILIKE $${paramIndex} OR
        l."Phone" ILIKE $${paramIndex}
      )`);
      values.push(term);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Conteo total para paginación (uniendo con Users para detectar si ya es cliente)
    const countSql = `
      SELECT COUNT(*)::int AS total
      FROM "Leads" l
      LEFT JOIN "Users" u ON LOWER(u."Email") = LOWER(l."Email") AND u."IsDeleted" = false
      ${whereClause};
    `;
    const countRes = await pool.query(countSql, values);
    const total = countRes.rows[0]?.total || 0;

    // Paginación
    const p = Math.max(1, Number(page) || 1);
    const ps = Math.max(1, Math.min(100, Number(pageSize) || 10));
    const offset = (p - 1) * ps;

    // Consulta de registros con LEFT JOIN para detectar cuenta de usuario
    const selectSql = `
      SELECT 
        l.*,
        (u."Id" IS NOT NULL) AS has_user_account
      FROM "Leads" l
      LEFT JOIN "Users" u ON LOWER(u."Email") = LOWER(l."Email") AND u."IsDeleted" = false
      ${whereClause}
      ORDER BY l."Id" DESC
      LIMIT $${paramIndex++} OFFSET $${paramIndex++};
    `;
    const selectValues = [...values, ps, offset];
    const selectRes = await pool.query(selectSql, selectValues);

    const items = selectRes.rows.map(mapLeadRow);

    return res.json({
      total,
      items,
      page: p,
      pageSize: ps,
      totalPages: Math.ceil(total / ps) || 1,
    });
  } catch (err: any) {
    logger.error({ err: err.message }, '[Tickets] Error al listar leads desde PostgreSQL');
    return res.status(500).json({ message: err.message, items: [], total: 0 });
  }
});

// GET /api/tickets/:id - Detalle de ticket / lead
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const pool = await getDbPool();
    const id = Number(req.params.id);

    if (isNaN(id)) {
      return res.status(400).json({ message: 'ID de lead inválido' });
    }

    const query = `
      SELECT 
        l.*,
        (u."Id" IS NOT NULL) AS has_user_account
      FROM "Leads" l
      LEFT JOIN "Users" u ON LOWER(u."Email") = LOWER(l."Email") AND u."IsDeleted" = false
      WHERE l."Id" = $1;
    `;
    const result = await pool.query(query, [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Prospecto / ticket no encontrado' });
    }

    return res.json(mapLeadRow(result.rows[0]));
  } catch (err: any) {
    logger.error({ err: err.message, id: req.params.id }, '[Tickets] Error al consultar lead por ID');
    return res.status(500).json({ message: err.message });
  }
});

// PATCH /api/tickets/:id - Actualizar estado, notas o asignación
router.patch('/:id', async (req: AuthenticatedRequest, res: Response) => {
  const { status, notes, assignedTo } = req.body;
  const id = Number(req.params.id);

  if (isNaN(id)) {
    return res.status(400).json({ message: 'ID de lead inválido' });
  }

  try {
    const pool = await getDbPool();
    const userAssignee = assignedTo || req.user?.fullName || req.user?.name || req.user?.email || null;

    const updateQuery = `
      UPDATE "Leads"
      SET 
        "Status" = COALESCE($1, "Status"),
        "Notes" = COALESCE($2, "Notes"),
        "AssignedTo" = COALESCE($3, "AssignedTo"),
        "UpdatedAt" = NOW()
      WHERE "Id" = $4
      RETURNING *;
    `;
    const result = await pool.query(updateQuery, [status || null, notes || null, userAssignee, id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Prospecto / ticket no encontrado' });
    }

    return res.json(mapLeadRow(result.rows[0]));
  } catch (err: any) {
    logger.error({ err: err.message, id }, '[Tickets] Error al actualizar lead');
    return res.status(500).json({ message: err.message });
  }
});

// POST /api/tickets/:id/send-email - Enviar correo comercial al prospecto
router.post('/:id/send-email', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { to, subject, message } = req.body;
    if (!to || !message) {
      return res.status(400).json({ message: 'El correo de destino y el mensaje son requeridos.' });
    }
    const html = `
      <div style="font-family: Arial, Helvetica, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b; line-height: 1.6; border: 1px solid #e2e8f0; border-radius: 8px;">
        <div style="margin-bottom: 20px; border-bottom: 2px solid #2563eb; padding-bottom: 12px;">
          <h2 style="color: #2563eb; margin: 0; font-size: 20px;">CuadreEnv — Solicitud de Demostración & Soporte</h2>
        </div>
        <div style="white-space: pre-wrap; font-size: 14.5px; color: #334155; margin-bottom: 24px;">${message}</div>
        <div style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 14px 18px; border-radius: 6px; font-size: 12px; color: #64748b;">
          <strong>Equipo de Operaciones & Soporte — CuadreEnv USM</strong><br/>
          Software POS, Facturación & Cuadre de Caja en República Dominicana.<br/>
          Si prefieres comunicarte vía WhatsApp, puedes responder directamente al mensaje enviado a tu número telefónico.
        </div>
      </div>
    `;
    const result = await emailService.sendStatusNotification({
      to,
      subject: subject || 'Soporte y Demostración de CuadreEnv',
      html,
    });
    res.json({ ok: true, message: 'Correo enviado exitosamente', result });
  } catch (err: any) {
    logger.error({ err: err.message }, '[USM Tickets] Error enviando correo');
    res.status(500).json({ message: err.message || 'Error al enviar correo' });
  }
});

// POST /api/tickets - Registrar prospecto / ticket manual desde USM
router.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const pool = await getDbPool();
    const {
      fullName,
      email,
      phone,
      jobRole,
      companyName,
      rnc,
      businessType,
      branches,
      registers,
      city,
      modules,
      currentSystem,
      timeline,
      contactPref,
      message,
      notes,
      assignedTo,
      source,
      utm
    } = req.body;

    if (!fullName || !email) {
      return res.status(400).json({ message: 'Nombre completo y correo electrónico son obligatorios.' });
    }

    const modulesJson = JSON.stringify(Array.isArray(modules) ? modules : []);
    const utmJson = utm ? JSON.stringify(utm) : null;

    const insertSql = `
      INSERT INTO "Leads" (
        "FullName", "Email", "Phone", "JobRole", "CompanyName", "Rnc",
        "BusinessType", "Branches", "Registers", "City", "Modules",
        "CurrentSystem", "Timeline", "ContactPref", "Message", "Notes",
        "AssignedTo", "Status", "CreatedAt", "UpdatedAt", "Source", "Utm"
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11,
        $12, $13, $14, $15, $16,
        $17, 'new', NOW(), NOW(), $18, $19
      ) RETURNING *;
    `;

    const values = [
      fullName,
      email,
      phone || '',
      jobRole || null,
      companyName || 'Empresa Prospecto',
      rnc || null,
      businessType || 'retail',
      branches ? String(branches) : null,
      registers ? String(registers) : null,
      city || null,
      modulesJson,
      currentSystem || null,
      timeline || null,
      contactPref || 'whatsapp',
      message || null,
      notes || null,
      assignedTo || req.user?.fullName || null,
      source || 'usm_manual',
      utmJson
    ];

    const result = await pool.query(insertSql, values);
    return res.status(201).json(mapLeadRow(result.rows[0]));
  } catch (err: any) {
    logger.error({ err: err.message }, '[Tickets] Error al registrar ticket manual');
    return res.status(500).json({ message: err.message });
  }
});

export default router;
