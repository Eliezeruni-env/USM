import { Router, Response } from 'express';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../middleware/auth';
import { dotnetProxy } from '../services/dotnetProxy.service';
import { AuthenticatedRequest } from '../types';

const router = Router();

// GET /api/companies (o /api/Company)
router.get('/', async (_req: AuthenticatedRequest, res: Response) => {
  const companies = await dotnetProxy.getCompanies();
  res.json({ data: companies });
});

// POST /api/Company (o /api/companies) - Onboarding de cliente SaaS sin empresa
router.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, rnc, address, phone, email, adminEmail, adminFirstName, adminLastName, initialPassword, planName, planPrice } = req.body;
    if (!name || name.trim().length < 2) {
      return res.status(400).json({ message: 'El nombre de la empresa es obligatorio y debe tener al menos 2 caracteres.' });
    }

    const company = await dotnetProxy.createCompany({
      name: name.trim(),
      rnc,
      address,
      phone,
      email,
      adminEmail,
      adminFirstName,
      adminLastName,
      initialPassword,
      planName,
      planPrice
    }, req.user);

    const updatedUserPayload: any = {
      ...(req.user || {}),
      companyId: company.id,
      CompanyId: company.id,
      tenantId: company.id,
      TenantId: company.id,
      role: 'Admin'
    };

    const newAccessToken = jwt.sign(updatedUserPayload, JWT_SECRET, { expiresIn: '8h' });
    const newRefreshToken = jwt.sign({ sub: updatedUserPayload.sub || updatedUserPayload.id }, JWT_SECRET, { expiresIn: '7d' });

    res.status(200).json({
      company,
      data: company,
      tokens: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken
      }
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/companies/settings (o /api/v1/Company/settings o /CompanySettings/settings)
router.get('/settings', async (req: AuthenticatedRequest, res: Response) => {
  const companyId = req.query.companyId || req.user?.companyId || req.user?.tenantId || (req.user as any)?.CompanyId || 1;
  const settings = await dotnetProxy.getCompanySettings(companyId);
  res.json({ success: true, data: settings, ...settings });
});

// PUT /api/companies/settings
router.put('/settings', async (req: AuthenticatedRequest, res: Response) => {
  const companyId = req.body?.companyId || req.query.companyId || req.user?.companyId || req.user?.tenantId || (req.user as any)?.CompanyId || 1;
  const updated = await dotnetProxy.updateCompanySettings(companyId, req.body, req.user);
  res.json({ success: true, data: updated, ...updated });
});

// POST /api/companies/settings
router.post('/settings', async (req: AuthenticatedRequest, res: Response) => {
  const companyId = req.body?.companyId || req.query.companyId || req.user?.companyId || req.user?.tenantId || (req.user as any)?.CompanyId || 1;
  const updated = await dotnetProxy.updateCompanySettings(companyId, req.body, req.user);
  res.json({ success: true, data: updated, ...updated });
});

// GET /api/companies/:id/settings
router.get('/:id/settings', async (req: AuthenticatedRequest, res: Response) => {
  const companyId = req.params.id;
  const settings = await dotnetProxy.getCompanySettings(companyId);
  res.json({ success: true, data: settings, ...settings });
});

// PUT /api/companies/:id/settings
router.put('/:id/settings', async (req: AuthenticatedRequest, res: Response) => {
  const companyId = req.params.id;
  const updated = await dotnetProxy.updateCompanySettings(companyId, req.body, req.user);
  res.json({ success: true, data: updated, ...updated });
});

// GET /api/companies/:id - Obtener detalle de una empresa
router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const company = await dotnetProxy.getCompanyById(req.params.id);
    if (!company) {
      return res.status(404).json({ message: 'Empresa no encontrada.' });
    }
    res.json({ data: company });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/companies/:id - Actualizar empresa y su plan SaaS
router.put('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await dotnetProxy.updateCompany(req.params.id, req.body, req.user);
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/companies/:id - Suspender / Eliminar empresa
router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await dotnetProxy.deleteCompany(req.params.id, req.user);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/companies/:id/users - Obtener empleados de una empresa
router.get('/:id/users', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const users = dotnetProxy.getCompanyUsers(req.params.id);
    res.json({ data: users });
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
