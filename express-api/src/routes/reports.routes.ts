import { Router, Request, Response } from 'express';
import { dotnetProxy } from '../services/dotnetProxy.service';

const router = Router();

// GET /api/reports/summary - KPIs, métricas MRR, mora, desglose de planes
router.get('/summary', (_req: Request, res: Response) => {
  try {
    const summary = dotnetProxy.getReportsSummary();
    res.json(summary);
  } catch (err: any) {
    res.status(500).json({ message: err.message || 'Error al obtener reportería' });
  }
});

// GET /api/reports/overdue - Listado exclusivo de clientes en mora
router.get('/overdue', (_req: Request, res: Response) => {
  try {
    const summary = dotnetProxy.getReportsSummary();
    res.json({
      count: summary.kpis.overdueCount,
      totalDebt: summary.kpis.totalDebt,
      items: summary.overdueList
    });
  } catch (err: any) {
    res.status(500).json({ message: err.message || 'Error al obtener reporte de atrasos' });
  }
});

// GET /api/reports/payments - Historial completo de cobros
router.get('/payments', (req: Request, res: Response) => {
  try {
    const payments = dotnetProxy.getAllPayments(req.query);
    res.json({ total: payments.length, items: payments });
  } catch (err: any) {
    res.status(500).json({ message: err.message || 'Error al obtener pagos' });
  }
});

// GET /api/reports/clients - Listado detallado de clientes con proyectos y estado
router.get('/clients', async (req: Request, res: Response) => {
  try {
    const clients = await dotnetProxy.getReportsClients(req.query);
    res.json({ total: clients.length, items: clients });
  } catch (err: any) {
    res.status(500).json({ message: err.message || 'Error al obtener reporte de clientes' });
  }
});

// GET /api/reports/projects - Listado de proyectos con adopción y MRR
router.get('/projects', async (_req: Request, res: Response) => {
  try {
    const projects = await dotnetProxy.getReportsProjects();
    res.json({ total: projects.length, items: projects });
  } catch (err: any) {
    res.status(500).json({ message: err.message || 'Error al obtener reporte de proyectos' });
  }
});

export default router;
