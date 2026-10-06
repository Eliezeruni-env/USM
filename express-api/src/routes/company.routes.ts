import { Router, Response } from 'express';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../middleware/auth';
import { dotnetProxy } from '../services/dotnetProxy.service';
import { AuthenticatedRequest } from '../types';

const router = Router();

// GET /api/companies (o /api/Company)
router.get('/', (_req: AuthenticatedRequest, res: Response) => {
  res.json({ data: dotnetProxy.getCompanies() });
});

// POST /api/Company (o /api/companies) - Onboarding de cliente SaaS sin empresa
router.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, rnc, address, phone, email } = req.body;
    if (!name || name.trim().length < 2) {
      return res.status(400).json({ message: 'El nombre de la empresa es obligatorio y debe tener al menos 2 caracteres.' });
    }

    const company = await dotnetProxy.createCompany({ name: name.trim(), rnc, address, phone, email }, req.user);

    const updatedUserPayload: any = {
      ...(req.user || {}),
      companyId: company.id,
      CompanyId: company.id,
      role: 'Admin'
    };

    const newAccessToken = jwt.sign(updatedUserPayload, JWT_SECRET, { expiresIn: '8h' });
    const newRefreshToken = jwt.sign({ sub: updatedUserPayload.sub || updatedUserPayload.id }, JWT_SECRET, { expiresIn: '7d' });

    res.status(200).json({
      company,
      tokens: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken
      }
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/companies/:id/modules - Consultar módulos habilitados para una empresa
router.get('/:id/modules', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const modules = await dotnetProxy.getCompanyModules(req.params.id);
    res.json({ data: modules });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/companies/:id/modules - SuperAdmin actualiza los módulos de una empresa
router.post('/:id/modules', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const modules = req.body.modules || [];
    const result = await dotnetProxy.setCompanyModules(req.params.id, modules, req.user);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});
// GET /api/companies/:id/projects - Consultar proyectos asignados a una empresa
router.get('/:id/projects', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const projects = await dotnetProxy.getCompanyProjects(req.params.id);
    res.json({ data: { projectIds: projects } });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/companies/:id/projects - Asignar proyectos a una empresa
router.post('/:id/projects', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const projectIds = req.body.projectIds || [];
    const result = await dotnetProxy.setCompanyProjects(req.params.id, projectIds, req.user);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
