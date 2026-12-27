import path from 'path';
import fs from 'fs';
import express, { Request, Response, NextFunction } from 'express';
import { timingSafeEqual } from 'crypto';
import cors from 'cors';
import { config } from './config/env';
import { logger } from './utils/logger';
import { httpLogger } from './middleware/logger.middleware';
import { authenticateJwt } from './middleware/auth';
import { AuthenticatedRequest } from './types';

// Routes & Services
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/users.routes';
import companyRoutes from './routes/company.routes';
import reportRoutes from './routes/reports.routes';
import ticketRoutes from './routes/tickets.routes';
import auditRoutes from './routes/audit.routes';
import rolesRoutes from './routes/roles.routes';
import satelliteOpsRoutes from './routes/satelliteOps.routes';
import { rolesController } from './controllers/roles.controller';
import { dotnetProxy, setDotnetTargetOverride, getActiveDotnetTarget } from './services/dotnetProxy.service';
import { auditService } from './services/audit.service';
import { delinquencyService } from './services/delinquency.service';
import { dbService } from './services/db.service';
import { usmPersistenceService } from './services/usmPersistence.service';

const app = express();

// Middlewares: CORS con soporte explícito para X-SignalR-User-Agent y multi-headers SaaS
const allowedCorsHeaders = [
  'Authorization',
  'Content-Type',
  'X-Company-Id',
  'X-Idempotency-Key',
  'X-Requested-With',
  'X-Correlation-ID',
  'X-SignalR-User-Agent',
  'X-Timestamp',
  'X-Nonce',
  'X-Satellite-Key',
  'X-Api-Key',
  'X-Device-Id',
  'Device-Id',
  'device-id',
  'X-Target-Api',
  'x-target-api'
];

const corsOriginSetting = config.corsOrigin ? config.corsOrigin.trim() : '';
const defaultDevOrigins = [
  'http://localhost:4200',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:8080',
  'http://localhost:8081'
];
const configuredAllowedOrigins = corsOriginSetting && corsOriginSetting !== '*'
  ? corsOriginSetting.split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean)
  : (config.nodeEnv === 'production' ? [] : defaultDevOrigins);

const corsOriginConfig: cors.CorsOptions['origin'] = (origin, callback) => {
  // Permitir requests server-to-server sin header Origin o orígenes explícitamente autorizados
  if (!origin || configuredAllowedOrigins.includes(origin)) {
    callback(null, true);
  } else {
    callback(new Error(`Origen CORS no permitido: ${origin}`));
  }
};

app.use(cors({
  origin: corsOriginConfig,
  credentials: true,
  allowedHeaders: allowedCorsHeaders,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH']
}));
app.use(express.json());
app.use(httpLogger);

import jwt from 'jsonwebtoken';

// Rate Limiting & Anti-Replay Store en Memoria
const loginAttempts = new Map<string, { count: number; blockedUntil: number }>();
const licenseHits = new Map<string, { count: number; resetTime: number }>();
const usedNonces = new Set<string>();

const loginRateLimiter = (req: Request, res: Response, next: NextFunction) => {
  const ip = String(req.ip || req.socket.remoteAddress || '127.0.0.1');
  const now = Date.now();
  const record = loginAttempts.get(ip);

  if (record && record.blockedUntil > now) {
    const waitMins = Math.ceil((record.blockedUntil - now) / 60000);
    return res.status(429).json({
      success: false,
      message: `Demasiados intentos fallidos. Acceso bloqueado temporalmente por ${waitMins} minuto(s).`
    });
  }
  next();
};

const licenseRateLimiter = (req: Request, res: Response, next: NextFunction) => {
  const ip = String(req.ip || req.socket.remoteAddress || '127.0.0.1');
  const now = Date.now();
  const record = licenseHits.get(ip);

  if (!record || record.resetTime <= now) {
    licenseHits.set(ip, { count: 1, resetTime: now + 60000 });
  } else {
    record.count++;
    if (record.count > 120) {
      return res.status(429).json({ hasAccess: false, error: 'Tasa de peticiones excedida (Rate limit: 120 req/min).' });
    }
  }

  // Anti-Replay check: si se provee X-Timestamp y X-Nonce
  const timestamp = req.headers['x-timestamp'];
  const nonce = req.headers['x-nonce'];
  if (timestamp) {
    const clientTime = Number(timestamp);
    if (isNaN(clientTime) || Math.abs(now - clientTime) > 60000) {
      return res.status(400).json({ hasAccess: false, error: 'Replay protection: Marca de tiempo fuera de ventana permitida (60s).' });
    }
  }
  if (nonce && typeof nonce === 'string') {
    if (usedNonces.has(nonce)) {
      return res.status(400).json({ hasAccess: false, error: 'Replay protection: Nonce ya utilizado.' });
    }
    usedNonces.add(nonce);
    if (usedNonces.size > 5000) usedNonces.clear();
  }

  next();
};

// Health Check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'cuadreenv-usm-api',
    env: config.nodeEnv
  });
});

const requireSuperAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const role = String(req.user?.role || '').toLowerCase();
  if (!req.user?.isSuperUser && role !== 'superadmin') {
    return res.status(403).json({ success: false, message: 'Se requiere rol SuperAdmin para esta operación.' });
  }
  next();
};

// Endpoint protegido (solo SuperAdmin) para consultar o cambiar el ambiente de API (.NET) desde USM
app.get('/api/settings/target-api', authenticateJwt as express.RequestHandler, requireSuperAdmin as express.RequestHandler, (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: getActiveDotnetTarget()
  });
});

app.post('/api/settings/target-api', authenticateJwt as express.RequestHandler, requireSuperAdmin as express.RequestHandler, (req: Request, res: Response) => {
  const { target } = req.body || {};
  setDotnetTargetOverride(target);
  res.json({
    success: true,
    data: getActiveDotnetTarget()
  });
});

// Public / Satellite Verification Routes (Accessible by Satellite Backends)
app.post('/api/license/verify', licenseRateLimiter, async (req: Request, res: Response) => {
  try {
    const { clientEmail, clientId, projectCode, satelliteApiKey } = req.body;
    const result = await dotnetProxy.verifySatelliteLicense({
      clientEmail,
      clientId,
      projectCode,
      satelliteApiKey: satelliteApiKey || req.headers['x-satellite-key']
    });

    if (result.hasAccess) {
      const licenseToken = jwt.sign({
        sub: String(clientId || clientEmail),
        companyId: result.client?.id || clientId,
        projectCode,
        paymentStatus: result.paymentStatus,
        mode: 'FULL_ACCESS',
        validUntil: new Date(Date.now() + 8 * 3600 * 1000).toISOString()
      }, config.jwtSecret, { expiresIn: '8h' });

      return res.json({
        ...result,
        licenseToken,
        ttlSeconds: 8 * 3600,
        syncIntervalSeconds: 900
      });
    }

    // Si está en modo morosidad (> 5 días), permitir cierre de turnos sin bloquear transacciones en curso
    if (result.daysOverdue > 5) {
      const restrictedToken = jwt.sign({
        sub: String(clientId || clientEmail),
        companyId: result.client?.id || clientId,
        projectCode,
        mode: 'RESTRICTED_CLOSING_ONLY',
        allowNewSales: false,
        allowCashClosing: true
      }, config.jwtSecret, { expiresIn: '2h' });

      return res.status(200).json({
        ...result,
        mode: 'RESTRICTED_CLOSING_ONLY',
        allowNewSales: false,
        allowCashClosing: true,
        licenseToken: restrictedToken,
        message: 'Acceso en modo cierre por mora. Finalice el turno actual; la apertura de nuevas cajas está inhabilitada.'
      });
    }

    res.json(result);
  } catch (err: any) {
    logger.error({ err: err.message }, 'Error en verificación de licencia satélite');
    res.status(500).json({ hasAccess: false, error: err.message });
  }
});

// Módulo de Auditoría (Permite autenticación y consulta protegida)
app.use('/api/audit', auditRoutes);

// Auth routes (public login con rate limiter, compatible con /api/auth y /v1/auth del SaaS)
app.use('/api/auth', loginRateLimiter, authRoutes);
app.use('/v1/auth', loginRateLimiter, authRoutes);
app.use('/api/v1/auth', loginRateLimiter, authRoutes);

// Sincronización oficial de inicio de sesión e IP desde SaaS (Llamada backend-to-backend)
import { usersController } from './controllers/users.controller';
app.post('/api/users/login-sync', usersController.syncLogin);
app.post('/v1/users/login-sync', usersController.syncLogin);
app.post('/api/auth/login-sync', usersController.syncLogin);
app.post('/v1/auth/login-sync', usersController.syncLogin);

// Catálogo Canónico de Módulos (Acceso público y autenticado)
app.get('/api/modules', rolesController.getModules);
app.get('/v1/modules', rolesController.getModules);
app.get('/api/roles/modules', rolesController.getModules);
app.get('/v1/roles/modules', rolesController.getModules);

// Service-to-service entitlement reads for the SaaS API.
const matchesEntitlementsApiKey = (provided: string | undefined): boolean => {
  const expected = config.saasEntitlementsApiKey;
  if (!expected || !provided) return false;

  const expectedBytes = Buffer.from(expected);
  const providedBytes = Buffer.from(provided);
  return expectedBytes.length === providedBytes.length &&
    timingSafeEqual(expectedBytes, providedBytes);
};

const authorizeEntitlementRead = (req: Request, res: Response): boolean => {
  if (!config.saasEntitlementsApiKey) {
    res.status(503).json({ success: false, message: 'La clave interna de entitlements no está configurada.' });
    return false;
  }
  if (!matchesEntitlementsApiKey(req.header('X-Api-Key'))) {
    res.status(401).json({ success: false, message: 'Autenticación de servicio inválida.' });
    return false;
  }
  return true;
};

app.get('/api/internal/companies/:id/modules', async (req: Request, res: Response) => {
  if (!authorizeEntitlementRead(req, res)) return;
  const companyId = Number(req.params.id);
  if (!Number.isSafeInteger(companyId) || companyId <= 0) {
    res.status(400).json({ success: false, message: 'La empresa indicada no es válida.' });
    return;
  }
  try {
    res.json({ data: await dotnetProxy.getCompanyModules(companyId) });
  } catch (error) {
    logger.error({ err: error, companyId }, 'No se pudieron consultar los módulos de la empresa');
    res.status(500).json({ success: false, message: 'No se pudieron consultar los módulos de la empresa.' });
  }
});

app.get('/api/internal/companies/:id/projects', async (req: Request, res: Response) => {
  if (!authorizeEntitlementRead(req, res)) return;
  const companyId = Number(req.params.id);
  if (!Number.isSafeInteger(companyId) || companyId <= 0) {
    res.status(400).json({ success: false, message: 'La empresa indicada no es válida.' });
    return;
  }
  try {
    res.json({ data: { projectIds: await dotnetProxy.getCompanyProjects(companyId) } });
  } catch (error) {
    logger.error({ err: error, companyId }, 'No se pudieron consultar los proyectos de la empresa');
    res.status(500).json({ success: false, message: 'No se pudieron consultar los proyectos de la empresa.' });
  }
});

// Operaciones Satélite y Auditoría SaaS (/v1/ManageRequest, /v1/approvals, /v1/dgii/606, /v1/dgii/607)
app.use('/v1', satelliteOpsRoutes);
app.use('/api/v1', satelliteOpsRoutes);
app.use('/api', satelliteOpsRoutes);

// Endpoint público para recepción de leads / solicitudes de demo desde la Landing Page
import { getDbPool } from './services/db.service';
app.post(['/api/leads', '/v1/api/leads', '/v1/leads'], async (req: Request, res: Response) => {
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
      website,
      utm,
      source
    } = req.body;

    // Honeypot anti-spam
    if (website) {
      return res.status(200).json({ ok: true, message: 'Solicitud procesada' });
    }

    if (!fullName || !email) {
      return res.status(400).json({ ok: false, message: 'El nombre completo y correo electrónico son requeridos.' });
    }

    const modulesJson = JSON.stringify(Array.isArray(modules) ? modules : []);
    const utmJson = utm ? JSON.stringify(utm) : null;
    const ip = String(req.ip || req.socket.remoteAddress || '');
    const userAgent = String(req.headers['user-agent'] || '');

    const insertSql = `
      INSERT INTO "Leads" (
        "FullName", "Email", "Phone", "JobRole", "CompanyName", "Rnc",
        "BusinessType", "Branches", "Registers", "City", "Modules",
        "CurrentSystem", "Timeline", "ContactPref", "Message",
        "Status", "CreatedAt", "UpdatedAt", "Source", "Utm", "Ip", "UserAgent"
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11,
        $12, $13, $14, $15,
        'new', NOW(), NOW(), $16, $17, $18, $19
      ) RETURNING "Id";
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
      source || 'landing',
      utmJson,
      ip,
      userAgent
    ];

    const result = await pool.query(insertSql, values);
    const newId = result.rows[0]?.Id;

    logger.info({ leadId: newId, email, fullName }, '[Leads] Nueva solicitud de demo recibida');
    return res.status(201).json({ ok: true, id: newId, message: 'Solicitud de demostración recibida exitosamente' });
  } catch (err: any) {
    logger.error({ err: err.message }, '[Leads] Error al registrar solicitud de demo');
    return res.status(500).json({ ok: false, message: err.message || 'Error al procesar solicitud' });
  }
});

// Protected API Routes (scoped so the React SPA and static assets remain publicly accessible)
app.use(['/api', '/v1', '/CompanySettings'], authenticateJwt as express.RequestHandler);
app.use('/api/users', userRoutes);
app.use('/v1/users', userRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/Company', companyRoutes);
app.use('/v1/Company', companyRoutes);
app.use('/api/v1/Company', companyRoutes);
app.use('/v1/companies', companyRoutes);
app.use('/api/v1/companies', companyRoutes);
app.use('/CompanySettings', companyRoutes);
app.use('/api/CompanySettings', companyRoutes);
app.use('/v1/CompanySettings', companyRoutes);
app.use('/api/v1/CompanySettings', companyRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/tickets', ticketRoutes);

// Gestión RBAC de Roles y Permisos por Tenant
app.use('/api/roles', rolesRoutes);
app.use('/v1/roles', rolesRoutes);
app.use('/api/v1/roles', rolesRoutes);

// Planes de Suscripción persistidos en PostgreSQL
app.get('/api/subscription-plans', async (_req: Request, res: Response) => {
  try {
    const plans = await usmPersistenceService.getSubscriptionPlans();
    res.json({ success: true, data: plans });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/subscription-plans', async (req: Request, res: Response) => {
  try {
    const created = await usmPersistenceService.createSubscriptionPlan(req.body || {});
    res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.put('/api/subscription-plans/:id', async (req: Request, res: Response) => {
  try {
    const updated = await usmPersistenceService.updateSubscriptionPlan(String(req.params.id), req.body || {});
    if (!updated) return res.status(404).json({ success: false, message: 'Plan no encontrado' });
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.delete('/api/subscription-plans/:id', async (req: Request, res: Response) => {
  try {
    const deleted = await usmPersistenceService.deleteSubscriptionPlan(String(req.params.id));
    if (!deleted) return res.status(404).json({ success: false, message: 'Plan no encontrado' });
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Módulos por Proyecto persistidos en PostgreSQL
app.get('/api/project-modules', async (_req: Request, res: Response) => {
  try {
    const modules = await usmPersistenceService.getProjectModules();
    res.json({ success: true, data: modules });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/project-modules', async (req: Request, res: Response) => {
  try {
    const created = await usmPersistenceService.createProjectModule(req.body || {});
    res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.patch('/api/project-modules/:id/toggle', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.body || {};
    if (!projectId) return res.status(400).json({ success: false, message: 'projectId es requerido' });
    const updated = await usmPersistenceService.toggleProjectModule(String(req.params.id), String(projectId));
    if (!updated) return res.status(404).json({ success: false, message: 'Módulo no encontrado' });
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.delete('/api/project-modules/:id', async (req: Request, res: Response) => {
  try {
    const deleted = await usmPersistenceService.deleteProjectModule(String(req.params.id));
    if (!deleted) return res.status(404).json({ success: false, message: 'Módulo no encontrado' });
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Analítica en Tiempo Real desde PostgreSQL
app.get('/api/analytics/realtime', async (_req: Request, res: Response) => {
  try {
    const analytics = await usmPersistenceService.getRealtimeAnalytics();
    res.json({ success: true, data: analytics });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
app.get('/api/projects', async (_req: Request, res: Response) => {
  try {
    const projects = await dotnetProxy.getProjects();
    res.json({ data: projects });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
app.get('/api/projects/:id', async (req: Request, res: Response) => {
  try {
    const projects = await dotnetProxy.getProjects();
    const p = (projects as any[]).find(proj => proj.id === req.params.id);
    if (!p) return res.status(404).json({ success: false, message: 'Proyecto no encontrado' });
    res.json({ success: true, data: p });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/projects', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const created = await dotnetProxy.createProject(req.body, req.user);
    auditService.log({
      action: 'CREATE_PROJECT',
      actionLabel: 'Creación de Proyecto',
      entityType: 'PROJECT',
      entityId: created.id,
      description: `Plataforma "${created.name}" (${created.id}) agregada al catálogo con canon de $${created.price} ${created.currency}/mes`,
      performedBy: req.user?.name || req.user?.fullName || 'Admin Principal',
      userEmail: req.user?.email || 'admin@cuadreenv.com',
      severity: 'MEDIUM',
      details: { projectId: created.id, name: created.name, price: created.price, category: created.category }
    });
    res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.put('/api/projects/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await dotnetProxy.updateProject(req.params.id, req.body, req.user);
    if (!updated) return res.status(404).json({ success: false, message: 'Proyecto no encontrado' });
    auditService.log({
      action: 'UPDATE_PROJECT',
      actionLabel: 'Modificación de Proyecto',
      entityType: 'PROJECT',
      entityId: updated.id,
      description: `Parámetros comerciales y módulos actualizados para "${updated.name}" (${updated.id})`,
      performedBy: req.user?.name || req.user?.fullName || 'Admin Principal',
      userEmail: req.user?.email || 'admin@cuadreenv.com',
      severity: 'INFO',
      details: { projectId: updated.id, price: updated.price, features: updated.features }
    });
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.delete('/api/projects/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const deleted = await dotnetProxy.deleteProject(req.params.id, req.user);
    if (!deleted) return res.status(404).json({ success: false, message: 'Proyecto no encontrado' });
    auditService.log({
      action: 'DELETE_PROJECT',
      actionLabel: 'Eliminación de Proyecto',
      entityType: 'PROJECT',
      entityId: String(req.params.id),
      description: `La plataforma "${deleted.name}" (${deleted.id}) fue eliminada permanentemente del catálogo`,
      performedBy: req.user?.name || req.user?.fullName || 'Admin Principal',
      userEmail: req.user?.email || 'admin@cuadreenv.com',
      severity: 'CRITICAL',
      status: 'WARNING',
      details: { projectId: deleted.id, name: deleted.name }
    });
    res.json({ success: true, data: deleted });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Endpoint administrativo para ejecutar corte de morosidad bajo demanda o por cron externo
app.post('/api/admin/jobs/delinquency-check', async (_req: Request, res: Response) => {
  try {
    const report = await delinquencyService.runDailyCheck();
    res.json({ success: true, message: 'Chequeo de morosidad ejecutado exitosamente.', report });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Serve frontend static build in production (Deployable monolithic container)
const possibleFrontendPaths = [
  path.resolve(__dirname, '../../frontend-react/dist'),
  path.resolve(__dirname, '../frontend-react/dist'),
  path.resolve(__dirname, './public'),
  path.resolve(__dirname, '../public'),
  path.resolve(process.cwd(), 'frontend-react/dist'),
  path.resolve(process.cwd(), 'public'),
  path.resolve(process.cwd(), 'dist/public')
];
const frontendDistPath = possibleFrontendPaths.find(p => fs.existsSync(p));

if (frontendDistPath) {
  logger.info({ frontendDistPath }, 'Sirviendo Frontend React SPA desde assets estáticos');
  app.use(express.static(frontendDistPath));
  app.get('*', (req: Request, res: Response, next: NextFunction) => {
    if (
      req.path.startsWith('/api') ||
      req.path.startsWith('/v1') ||
      req.path.startsWith('/CompanySettings') ||
      req.path.startsWith('/health')
    ) {
      return next();
    }
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

// Global error handler
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  logger.error({ err }, 'Error no controlado en Express API');
  res.status(err.status || 500).json({ message: err.message || 'Internal Server Error' });
});

const PORT = config.port;
const server = app.listen(PORT, () => {
  logger.info(`🚀 Express + TypeScript API escuchando en el puerto ${PORT} [Entorno: ${config.nodeEnv}]`);
  logger.info(`📧 SuperAdmin configurado desde entorno: ${config.userManagementEmail}`);
  // Hidratar sesiones, RBAC, planes y módulos desde PostgreSQL
  void usmPersistenceService.bootstrap();
  // Iniciar planificador automático diario de morosidad
  delinquencyService.startScheduler();
});

process.on('SIGTERM', () => {
  logger.info('Recibido SIGTERM, cerrando servidor ordenadamente...');
  delinquencyService.stopScheduler();
  dbService.close().catch(() => {});
  server.close(() => process.exit(0));
});

process.on('SIGINT', () => {
  logger.info('Recibido SIGINT, cerrando servidor ordenadamente...');
  delinquencyService.stopScheduler();
  dbService.close().catch(() => {});
  server.close(() => process.exit(0));
});

export default app;
