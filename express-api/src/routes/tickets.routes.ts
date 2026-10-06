import { Router, Request, Response } from 'express';
import { dotnetProxy } from '../services/dotnetProxy.service';
import { AuthenticatedRequest } from '../types';

const router = Router();

// GET /api/tickets - Listado de quejas y tickets con filtros
router.get('/', (req: Request, res: Response) => {
  try {
    const tickets = dotnetProxy.getTickets(req.query);
    res.json({ total: tickets.length, items: tickets });
  } catch (err: any) {
    res.status(500).json({ message: err.message || 'Error al obtener tickets' });
  }
});

// GET /api/tickets/:id - Detalle de ticket e historial de respuestas
router.get('/:id', (req: Request, res: Response) => {
  try {
    const ticket = dotnetProxy.getTicketById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket no encontrado' });
    }
    res.json(ticket);
  } catch (err: any) {
    res.status(500).json({ message: err.message || 'Error al obtener ticket' });
  }
});

// POST /api/tickets - Crear nuevo ticket/queja
router.post('/', (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description } = req.body;
    if (!title || !description) {
      return res.status(400).json({ message: 'Título y descripción son requeridos' });
    }
    const created = dotnetProxy.createTicket(req.body, req.user);
    res.status(201).json(created);
  } catch (err: any) {
    res.status(500).json({ message: err.message || 'Error al crear ticket' });
  }
});

// PATCH /api/tickets/:id - Actualizar estado, prioridad o asignación
router.patch('/:id', (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = dotnetProxy.updateTicket(req.params.id, req.body, req.user);
    if (!updated) {
      return res.status(404).json({ message: 'Ticket no encontrado' });
    }
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ message: err.message || 'Error al actualizar ticket' });
  }
});

// POST /api/tickets/:id/responses - Agregar respuesta en la conversación del ticket
router.post('/:id/responses', (req: AuthenticatedRequest, res: Response) => {
  try {
    const { message, sender, senderType } = req.body;
    if (!message) {
      return res.status(400).json({ message: 'El mensaje de respuesta es requerido' });
    }
    const response = dotnetProxy.addTicketResponse(req.params.id, { message, sender, senderType }, req.user);
    if (!response) {
      return res.status(404).json({ message: 'Ticket no encontrado' });
    }
    res.status(201).json(response);
  } catch (err: any) {
    res.status(500).json({ message: err.message || 'Error al responder al ticket' });
  }
});

export default router;
