import { Router, Request, Response } from 'express';
import axios from 'axios';
import { AuthenticatedRequest } from '../types';
import { emailService } from '../services/email.service';
import { dotnetProxy } from '../services/dotnetProxy.service';

const router = Router();

const LANDING_API_URL = process.env.LANDING_API_URL || 'http://localhost:8787';
const LANDING_ADMIN_TOKEN = process.env.LANDING_ADMIN_TOKEN || 'cuadreenv-admin-leads-token-2026';

const landingClient = axios.create({
  baseURL: LANDING_API_URL,
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${LANDING_ADMIN_TOKEN}`,
  },
  timeout: 3000,
});

// GET /api/tickets/stats - Métricas consolidadas de tickets / prospectos
router.get('/stats', async (_req: Request, res: Response) => {
  try {
    const response = await landingClient.get('/api/leads/stats');
    return res.json(response.data);
  } catch (err: any) {
    // Fallback a SQL Server dbo.Tickets
    try {
      const tickets = await dotnetProxy.getTickets({});
      const byStatus: Record<string, number> = {
        Abierto: 0,
        'En Proceso': 0,
        Resuelto: 0,
        Cerrado: 0,
      };
      tickets.forEach((t: any) => {
        const st = t.status || 'Abierto';
        byStatus[st] = (byStatus[st] || 0) + 1;
      });
      return res.json({
        total: tickets.length,
        last7Days: tickets.length,
        byStatus,
        byBusinessType: [{ type: 'Comercial & Soporte', count: tickets.length }],
      });
    } catch (sqlErr: any) {
      return res.status(500).json({ message: sqlErr.message });
    }
  }
});

// GET /api/tickets - Listado de tickets / leads
router.get('/', async (req: Request, res: Response) => {
  const { status, search, q, businessType, page, pageSize, includeWon } = req.query;
  const isExplicitWon = status === 'won';
  const isSpecificStatus = status && status !== 'all';
  const shouldExcludeWon = !isExplicitWon && (!isSpecificStatus || status === 'all') && includeWon !== 'true';

  try {
    const response = await landingClient.get('/api/leads', {
      params: {
        status: isSpecificStatus ? status : undefined,
        excludeWon: shouldExcludeWon ? 'true' : undefined,
        search: search || q || undefined,
        businessType: businessType && businessType !== 'all' ? businessType : undefined,
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 10,
      },
    });

    const data = response.data;
    return res.json({
      total: data.total ?? data.items?.length ?? 0,
      items: data.items || [],
      page: data.page || (page ? Number(page) : 1),
      pageSize: data.pageSize || (pageSize ? Number(pageSize) : 10),
      totalPages: data.totalPages || 1,
    });
  } catch (_landingErr: any) {
    // Fallback directo y transparente a SQL Server dbo.Tickets
    try {
      let allTickets = await dotnetProxy.getTickets({
        q: (search || q) as string,
        status: status as string,
      });

      if (shouldExcludeWon) {
        allTickets = allTickets.filter((t: any) => {
          const st = (t.status || '').toLowerCase().trim();
          return st !== 'won' && st !== 'ganado' && st !== 'cliente';
        });
      }

      const p = page ? Math.max(1, Number(page)) : 1;
      const ps = pageSize ? Math.max(1, Number(pageSize)) : 10;
      const start = (p - 1) * ps;
      const pagedItems = allTickets.slice(start, start + ps);

      return res.json({
        total: allTickets.length,
        items: pagedItems.map((t: any) => ({
          id: t.dbId || t.id,
          ticketCode: t.id,
          ticketNumber: t.ticketNumber,
          fullName: t.userName,
          email: t.userEmail,
          phone: '(809) 555-0100',
          companyName: t.companyName,
          businessType: t.category,
          status: (t.status || 'new').toLowerCase().replace(' ', '_'),
          message: t.description,
          assignedTo: t.assignedTo,
          createdAt: t.createdAt,
          updatedAt: t.updatedAt,
          responses: t.responses || [],
        })),
        page: p,
        pageSize: ps,
        totalPages: Math.ceil(allTickets.length / ps) || 1,
      });
    } catch (sqlErr: any) {
      return res.status(500).json({ message: sqlErr.message, items: [], total: 0 });
    }
  }
});

// GET /api/tickets/:id - Detalle de ticket
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const response = await landingClient.get(`/api/leads/${req.params.id}`);
    return res.json(response.data);
  } catch (_err: any) {
    try {
      const ticket = await dotnetProxy.getTicketById(req.params.id);
      if (!ticket) return res.status(404).json({ message: 'Ticket no encontrado' });
      return res.json({
        id: ticket.dbId || ticket.id,
        ticketCode: ticket.id,
        ticketNumber: ticket.ticketNumber,
        fullName: ticket.userName,
        email: ticket.userEmail,
        phone: '(809) 555-0100',
        companyName: ticket.companyName,
        businessType: ticket.category,
        status: (ticket.status || 'new').toLowerCase().replace(' ', '_'),
        message: ticket.description,
        assignedTo: ticket.assignedTo,
        createdAt: ticket.createdAt,
        updatedAt: ticket.updatedAt,
        responses: ticket.responses || [],
      });
    } catch (sqlErr: any) {
      return res.status(500).json({ message: sqlErr.message });
    }
  }
});

// PATCH /api/tickets/:id - Actualizar estado, notas o asignación
router.patch('/:id', async (req: AuthenticatedRequest, res: Response) => {
  const { status, notes, assignedTo } = req.body;
  try {
    const response = await landingClient.patch(`/api/leads/${req.params.id}`, {
      status,
      notes,
      assignedTo: assignedTo || req.user?.fullName || req.user?.name || req.user?.email || undefined,
    });
    return res.json(response.data);
  } catch (_err: any) {
    try {
      const updated = await dotnetProxy.updateTicket(req.params.id, {
        status,
        assignedTo,
      }, req.user);
      return res.json(updated);
    } catch (sqlErr: any) {
      return res.status(500).json({ message: sqlErr.message });
    }
  }
});

// POST /api/tickets/:id/responses - Añadir respuesta al ticket
router.post('/:id/responses', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { message, sender, senderType } = req.body;
    if (!message) return res.status(400).json({ message: 'El mensaje es obligatorio' });
    const response = await dotnetProxy.addTicketResponse(req.params.id, {
      message,
      sender: sender || req.user?.fullName || req.user?.name,
      senderType: senderType || 'admin',
    }, req.user);
    return res.status(201).json(response);
  } catch (err: any) {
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
    console.error('[USM Tickets] Error enviando correo:', err);
    res.status(500).json({ message: err.message || 'Error al enviar correo' });
  }
});

// POST /api/tickets - Registrar prospecto / ticket manual
router.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const response = await landingClient.post('/api/leads', req.body);
    return res.status(201).json(response.data);
  } catch (_err: any) {
    try {
      const created = await dotnetProxy.createTicket(req.body, req.user);
      return res.status(201).json(created);
    } catch (sqlErr: any) {
      return res.status(500).json({ message: sqlErr.message });
    }
  }
});

export default router;
