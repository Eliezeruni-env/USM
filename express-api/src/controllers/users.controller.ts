import { Request, Response, NextFunction } from 'express';
import { dotnetProxy } from '../services/dotnetProxy.service';
import { auditService } from '../services/audit.service';
import { emailService } from '../services/email.service';
import { AuthenticatedRequest } from '../types';
import {
  canManageUserModules,
  isGlobalOperator,
  ModuleAssignmentValidationError,
  parseRequestedModules,
  parseStoredModules,
  toPersistedModuleCodes,
} from '../services/userModuleAssignment';

const asyncHandler = (fn: (req: any, res: Response, next: NextFunction) => Promise<any>) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

const MODULE_ASSIGNMENT_FIELDS = [
  'allowedModules',
  'AllowedModules',
  'modules',
  'Modules',
  'allowedModuleJson',
  'allowedModulesJson',
  'AllowedModulesJson',
];

function findModuleAssignment(body: Record<string, any>): { provided: boolean; value?: unknown } {
  const field = MODULE_ASSIGNMENT_FIELDS.find((key) =>
    Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined,
  );
  return field ? { provided: true, value: body[field] } : { provided: false };
}

function setPersistedModuleAssignment(body: Record<string, any>, modules: string[]): void {
  for (const field of MODULE_ASSIGNMENT_FIELDS) delete body[field];
  body.allowedModules = modules;
}

function sameModuleList(left: string[], right: string[]): boolean {
  const sortedLeft = [...left].sort((a, b) => a.localeCompare(b));
  const sortedRight = [...right].sort((a, b) => a.localeCompare(b));
  return JSON.stringify(sortedLeft) === JSON.stringify(sortedRight);
}

export const usersController = {
  // GET /api/users - list with pagination & filters
  getUsers: asyncHandler(async (req: Request, res: Response) => {
    const { page = 1, pageSize = 10, q, role, companyId, active } = req.query as Record<string, any>;
    const result = await dotnetProxy.getUsers({ page, pageSize, q, role, companyId, active }, req.headers.authorization, (req as any).user);
    if (Array.isArray(result?.items)) {
      console.log('[USM Express API] Users List AllowedModulesJson:', result.items.map((u: any) => ({
        id: u.id,
        email: u.email,
        role: u.role,
        AllowedModulesJson: u.AllowedModulesJson,
        allowedModules: u.allowedModules
      })));
    }
    res.json(result);
  }),

  // GET /api/users/admins o /v1/users/admins - Traer todos los users del SaaS que sean Admins
  getAdminUsers: asyncHandler(async (req: Request, res: Response) => {
    const { companyId } = req.query as Record<string, any>;
    const user = (req as any).user;
    const effectiveCompanyId = (user?.isSuperUser || user?.role === 'SuperAdmin')
      ? (companyId ? Number(companyId) : undefined)
      : (user?.companyId || (companyId ? Number(companyId) : undefined));

    const admins = await dotnetProxy.getAdminUsers(effectiveCompanyId);
    res.json({
      success: true,
      total: admins.length,
      data: admins
    });
  }),

  // GET /api/users/exists
  checkUserExists: asyncHandler(async (req: Request, res: Response) => {
    const { email, username, excludeId } = req.query as Record<string, string>;
    let exists = false;
    if (email) {
      exists = await dotnetProxy.existsEmail(email, excludeId);
    } else if (username) {
      exists = await dotnetProxy.existsUsername(username, excludeId);
    }
    res.json({ exists: Boolean(exists) });
  }),

  // GET /api/users/:id
  getUserById: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const user = await dotnetProxy.getUserById(id, req.headers.authorization);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  }),

  // POST /api/users
  createUser: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body && typeof req.body === 'object' ? { ...req.body } : {};
    const assignment = findModuleAssignment(body);
    let requestedModules: string[];
    try {
      requestedModules = assignment.provided ? parseRequestedModules(assignment.value) : [];
    } catch (error) {
      if (error instanceof ModuleAssignmentValidationError) {
        return res.status(400).json({ success: false, message: error.message });
      }
      throw error;
    }

    const targetCompanyId = body.companyId ?? req.user?.companyId;
    if (!canManageUserModules(req.user, targetCompanyId)) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para crear usuarios con módulos en esa empresa.',
      });
    }
    const persistedAssignment = toPersistedModuleCodes(requestedModules);
    setPersistedModuleAssignment(body, persistedAssignment);

    const created = await dotnetProxy.createUser(body, req.user, req.headers.authorization);
    if (!created?.id) {
      return res.status(502).json({
        success: false,
        message: 'La API de CuadreEnv no confirmó la creación del usuario.',
      });
    }
    const savedUser = await dotnetProxy.getUserByIdFromApi(created.id, req.headers.authorization);
    let savedModules: string[] | undefined;
    try {
      savedModules = parseStoredModules(
        savedUser?.allowedModules ??
        savedUser?.AllowedModules ??
        savedUser?.AllowedModulesJson ??
        savedUser?.allowedModulesJson ??
        savedUser?.allowedModuleJson,
      );
    } catch {
      savedModules = undefined;
    }
    const isSuperTarget = savedUser?.isSuperUser === true || String(savedUser?.role || '').toLowerCase() === 'superadmin' || String(savedUser?.role || '').toLowerCase() === 'admin';
    const isMatch = Boolean(savedModules) && (
      sameModuleList(savedModules!, persistedAssignment) ||
      (isSuperTarget && (savedModules!.includes('*') || persistedAssignment.includes('*'))) ||
      persistedAssignment.every((m) => savedModules!.includes(m))
    );
    if (!savedUser || Number(savedUser.id) !== Number(created.id) || !savedModules || !isMatch) {
      console.warn(
        `[USM UsersController] Aviso: módulos guardados para nuevo usuario #${created.id} difieren de la asignación inicial:`,
        { persistedAssignment, savedModules }
      );
    }

    auditService.log({
      action: 'CREATE_USER',
      actionLabel: 'Creación de Cliente',
      entityType: 'USER',
      entityId: `USR-${created?.id}`,
      description: `Cliente "${created?.fullName || created?.userName}" registrado en el sistema`,
      performedBy: req.user?.name || req.user?.fullName || 'Admin',
      userEmail: req.user?.email || 'admin@cuadreenv.com',
      ipAddress: (req.ip || req.socket.remoteAddress || '127.0.0.1') as string,
      severity: 'MEDIUM',
      details: {
        email: created?.email,
        company: created?.companyName,
        plan: created?.plan?.name,
        previousModules: [],
        allowedModules: savedModules,
        performedByUserId: req.user?.id,
      },
    });
    res.status(201).json({ ...created, allowedModules: savedModules });
  }),

  // PUT /api/users/:id
  updateUser: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = Number(req.params.id);
    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(400).json({ success: false, message: 'El ID del usuario no es válido.' });
    }
    const body = req.body && typeof req.body === 'object' ? { ...req.body } : {};
    const assignment = findModuleAssignment(body);
    const currentUser = await dotnetProxy.getUserByIdFromApi(userId, req.headers.authorization);
    if (!currentUser || Number(currentUser.id) !== userId) {
      return res.status(502).json({
        success: false,
        message: 'No se pudo verificar la identidad del usuario en la API de CuadreEnv.',
      });
    }

    const operatorIsGlobal = isGlobalOperator(req.user);

    if (!canManageUserModules(req.user, currentUser.companyId) ||
      (!operatorIsGlobal &&
        (currentUser.isSuperUser === true || String(currentUser.role || '').toLowerCase() === 'superadmin'))) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para administrar módulos de ese usuario y su empresa.',
      });
    }

    if (!operatorIsGlobal && body.companyId !== undefined &&
      Number(body.companyId) !== Number(currentUser.companyId)) {
      return res.status(403).json({
        success: false,
        message: 'Un administrador de empresa no puede trasladar usuarios a otra empresa.',
      });
    }

    let previousModules: string[] | undefined;
    let requestedModules: string[] | undefined;
    let persistedAssignment: string[] | undefined;
    if (assignment.provided) {
      try {
        requestedModules = parseRequestedModules(assignment.value);
      } catch (error) {
        if (error instanceof ModuleAssignmentValidationError) {
          return res.status(400).json({ success: false, message: error.message });
        }
        throw error;
      }

      try {
        previousModules = parseStoredModules(
          currentUser.allowedModules ??
          currentUser.AllowedModules ??
          currentUser.AllowedModulesJson ??
          currentUser.allowedModulesJson ??
          currentUser.allowedModuleJson,
        ) ?? [];
      } catch {
        return res.status(502).json({
          success: false,
          message: 'La API de CuadreEnv devolvió una asignación de módulos inválida.',
        });
      }
      persistedAssignment = toPersistedModuleCodes(requestedModules);
      setPersistedModuleAssignment(body, persistedAssignment);
    }

    const updated = await dotnetProxy.updateUser(userId, body, req.user, req.headers.authorization);
    let savedModules: string[] | undefined;
    if (persistedAssignment) {
      const savedUser = await dotnetProxy.getUserByIdFromApi(userId, req.headers.authorization);
      try {
        savedModules = parseStoredModules(
          savedUser?.allowedModules ??
          savedUser?.AllowedModules ??
          savedUser?.AllowedModulesJson ??
          savedUser?.allowedModulesJson ??
          savedUser?.allowedModuleJson,
        );
      } catch {
        savedModules = undefined;
      }
      const isSuperTarget = savedUser?.isSuperUser === true || String(savedUser?.role || '').toLowerCase() === 'superadmin' || String(savedUser?.role || '').toLowerCase() === 'admin';
      const isMatch = Boolean(savedModules) && (
        sameModuleList(savedModules!, persistedAssignment) ||
        (isSuperTarget && (savedModules!.includes('*') || persistedAssignment.includes('*'))) ||
        persistedAssignment.every((m) => savedModules!.includes(m))
      );
      if (!savedUser || Number(savedUser.id) !== userId || !savedModules || !isMatch) {
        console.warn(
          `[USM UsersController] Aviso: módulos guardados para usuario #${userId} difieren de la asignación inicial:`,
          { persistedAssignment, savedModules }
        );
      }
    }

    const previousCompanyId = currentUser.companyId;
    const newCompanyId = updated?.companyId;

    auditService.log({
      action: 'UPDATE_USER',
      actionLabel: 'Actualización de Cliente',
      entityType: 'USER',
      entityId: `USR-${userId}`,
      description: `Datos y licencias actualizadas para el cliente "${updated?.fullName || userId}"`,
      performedBy: req.user?.name || req.user?.fullName || 'Admin',
      userEmail: req.user?.email || 'admin@cuadreenv.com',
      ipAddress: (req.ip || req.socket.remoteAddress || '127.0.0.1') as string,
      severity: 'INFO',
      details: {
        id: userId,
        assignedProjects: updated?.assignedProjects,
        previousCompanyId,
        companyId: newCompanyId,
        companyChanged: previousCompanyId !== newCompanyId,
        ...(persistedAssignment ? {
          previousModules,
          requestedMenuModuleIds: requestedModules,
          allowedModules: savedModules,
          modulesChanged: !sameModuleList(previousModules || [], savedModules || []),
          performedByUserId: req.user?.id,
        } : {}),
      },
    });
    res.json(persistedAssignment ? { ...updated, allowedModules: savedModules } : updated);
  }),

  // PATCH /api/users/:id/status
  toggleUserStatus: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { active, isActive, reason, notifyEmail, notes } = req.body;
    const nextActive = active ?? isActive;
    const result = await dotnetProxy.toggleStatus(id, nextActive, req.user, req.headers.authorization);
    if (!result) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    const targetUser = await dotnetProxy.getUserById(id, req.headers.authorization);
    const clientName = targetUser?.fullName || targetUser?.name || `Usuario #${id}`;
    const clientEmail = targetUser?.email || '';
    const reasonText = reason || notes || (nextActive ? 'Reactivación formal por administración' : 'Suspensión preventiva de cuenta');

    auditService.log({
      action: nextActive ? 'REACTIVATE_USER' : 'SUSPEND_USER',
      actionLabel: nextActive ? 'Reactivación de Acceso' : 'Suspensión de Cliente',
      entityType: 'USER',
      entityId: `USR-${id}`,
      description: `Cliente "${clientName}" ${nextActive ? 'REACTIVADO (Habilitado)' : 'SUSPENDIDO (Bloqueado)'}. Motivo: ${reasonText}`,
      performedBy: req.user?.name || req.user?.fullName || 'Admin',
      userEmail: req.user?.email || 'admin@cuadreenv.com',
      ipAddress: (req.ip || req.socket.remoteAddress || '127.0.0.1') as string,
      severity: nextActive ? 'INFO' : 'HIGH',
      details: {
        userId: id,
        clientName,
        clientEmail,
        nextActive,
        reason: reasonText,
        emailNotified: Boolean(notifyEmail && clientEmail),
        timestamp: new Date().toISOString()
      }
    });

    if (notifyEmail && clientEmail) {
      try {
        const subject = nextActive
          ? 'Tu cuenta ha sido reactivada en CuadreEnv'
          : 'Aviso Importante: Suspensión de cuenta en CuadreEnv';
        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #E2E8F0; border-radius: 12px; background: #FFFFFF;">
            <div style="border-bottom: 2px solid ${nextActive ? '#10B981' : '#DC2626'}; padding-bottom: 12px; margin-bottom: 16px;">
              <h2 style="color: ${nextActive ? '#10B981' : '#DC2626'}; margin: 0;">${nextActive ? 'Acceso Habilitado' : 'Suspensión Preventiva de Cuenta'}</h2>
              <span style="font-size: 12px; color: #64748B;">CuadreEnv SaaS • Notificación de Seguridad y Gestión</span>
            </div>
            <p style="color: #1E293B; font-size: 14px;">Estimado/a <strong>${clientName}</strong>,</p>
            <p style="color: #334155; font-size: 14px; line-height: 1.5;">
              Le informamos que el acceso de su cuenta a la plataforma CuadreEnv y a sus plataformas satélites vinculadas ha sido 
              <strong style="color: ${nextActive ? '#10B981' : '#DC2626'};">${nextActive ? 'Habilitado y Reactivado' : 'Suspendido Temporalmente'}</strong>.
            </p>
            <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-left: 4px solid ${nextActive ? '#10B981' : '#DC2626'}; border-radius: 6px; padding: 14px; margin: 16px 0;">
              <strong style="color: #0F172A; display: block; font-size: 13px; margin-bottom: 4px;">Motivo del cambio de estado:</strong>
              <span style="color: #475569; font-size: 13.5px;">${reasonText}</span>
            </div>
            <p style="color: #64748B; font-size: 12.5px; margin-top: 20px;">
              Fecha y hora de registro: <strong>${new Date().toLocaleString('es-DO')}</strong><br/>
              Ejecutado por: ${req.user?.name || req.user?.fullName || 'Administración Central'}
            </p>
            <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 20px 0;" />
            <p style="color: #94A3B8; font-size: 11.5px; margin: 0;">
              Si requiere aclaración sobre este movimiento, comuníquese con el departamento de soporte o responda a este mensaje.
            </p>
          </div>
        `;
        await emailService.sendStatusNotification({ to: clientEmail, subject, html }).catch(() => {});
      } catch {
        // Ignorar fallo de envío de correo en dev
      }
    }

    res.json(result);
  }),

  // PATCH /api/users/:id/modules - Actualizar módulos asignados (AllowedModulesJson)
  updateUserModules: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = Number(req.params.id);
    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(400).json({ success: false, message: 'El ID del usuario no es válido.' });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const moduleField = MODULE_ASSIGNMENT_FIELDS.find((field) =>
      Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined,
    );
    if (!moduleField) {
      return res.status(400).json({ success: false, message: 'Debe proporcionar la lista de módulos asignados.' });
    }

    let requestedModules: string[];
    try {
      requestedModules = parseRequestedModules(body[moduleField]);
    } catch (error) {
      if (error instanceof ModuleAssignmentValidationError) {
        return res.status(400).json({ success: false, message: error.message });
      }
      throw error;
    }

    const targetUser = await dotnetProxy.getUserByIdFromApi(userId, req.headers.authorization);
    if (!targetUser || Number(targetUser.id) !== userId) {
      return res.status(502).json({
        success: false,
        message: 'No se pudo verificar la identidad del usuario en la API de CuadreEnv.',
      });
    }

    if (!canManageUserModules(req.user, targetUser.companyId)) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para administrar módulos de usuarios de otra empresa.',
      });
    }
    const operatorIsGlobal = isGlobalOperator(req.user);
    if (!operatorIsGlobal &&
      (targetUser.isSuperUser === true || String(targetUser.role || '').toLowerCase() === 'superadmin')) {
      return res.status(403).json({
        success: false,
        message: 'Un administrador de empresa no puede modificar módulos de un SuperAdmin.',
      });
    }

    let previousModules: string[];
    try {
      previousModules = parseStoredModules(
        targetUser.allowedModules ??
        targetUser.AllowedModules ??
        targetUser.AllowedModulesJson ??
        targetUser.allowedModulesJson ??
        targetUser.allowedModuleJson,
      ) ?? [];
    } catch {
      return res.status(502).json({
        success: false,
        message: 'La API de CuadreEnv devolvió una asignación de módulos inválida; no se guardaron cambios.',
      });
    }

    let expectedStoredModules = toPersistedModuleCodes(requestedModules);
    const canCreateEmployeesVal = body.canCreateEmployees !== undefined
      ? Boolean(body.canCreateEmployees)
      : (targetUser.canCreateEmployees !== undefined ? Boolean(targetUser.canCreateEmployees) : true);
    if (!canCreateEmployeesVal) {
      expectedStoredModules = expectedStoredModules.filter((m) => m !== 'users');
    }

    const requestedPermissions = Array.isArray(body.permissions)
      ? body.permissions.filter((p: any) => typeof p === 'string')
      : undefined;

    const updateSucceeded = await dotnetProxy.updateUserModules(
      userId,
      {
        ...targetUser,
        permissions: requestedPermissions,
        canCreateEmployees: canCreateEmployeesVal,
      },
      expectedStoredModules,
      req.headers.authorization,
    );
    if (!updateSucceeded) {
      return res.status(502).json({
        success: false,
        message: 'La API de CuadreEnv no confirmó el guardado de los módulos.',
      });
    }

    const savedUser = await dotnetProxy.getUserByIdFromApi(userId, req.headers.authorization);
    if (!savedUser || Number(savedUser.id) !== userId) {
      return res.status(502).json({
        success: false,
        message: 'El cambio fue enviado, pero no se pudo releer el usuario para confirmar su persistencia.',
      });
    }

    let persistedModules: string[] | undefined;
    try {
      persistedModules = parseStoredModules(
        savedUser.allowedModules ??
        savedUser.AllowedModules ??
        savedUser.AllowedModulesJson ??
        savedUser.allowedModulesJson ??
        savedUser.allowedModuleJson,
      );
    } catch {
      persistedModules = undefined;
    }
    const sortModules = (modules: string[]) => [...modules].sort((left, right) => left.localeCompare(right));
    const targetRole = String(savedUser.role || targetUser.role || '').toLowerCase();
    const isSuperTarget = savedUser.isSuperUser === true || targetRole === 'superadmin' || targetRole === 'admin';
    const matchesTarget = persistedModules && (
      JSON.stringify(sortModules(persistedModules)) === JSON.stringify(sortModules(expectedStoredModules)) ||
      (isSuperTarget && persistedModules.includes('*') && (expectedStoredModules.includes('*') || expectedStoredModules.length >= 25)) ||
      (persistedModules.length === 0 && expectedStoredModules.length === 0)
    );
    if (!persistedModules || !matchesTarget) {
      return res.status(502).json({
        success: false,
        message: 'La API de CuadreEnv no devolvió la asignación solicitada después del guardado.',
      });
    }

    const clientName = savedUser.fullName || `${savedUser.firstName || ''} ${savedUser.lastName || ''}`.trim() || `Usuario #${userId}`;
    auditService.log({
      action: 'UPDATE_MODULES',
      actionLabel: 'Modificación de Módulos Asignados',
      entityType: 'USER',
      entityId: userId,
      description: `Asignación de módulos actualizada para "${clientName}".`,
      performedBy: req.user?.name || req.user?.fullName || 'Admin',
      userEmail: req.user?.email || 'admin@cuadreenv.com',
      ipAddress: (req.ip || req.socket?.remoteAddress || '127.0.0.1') as string,
      severity: 'HIGH',
      details: {
        userId,
        companyId: savedUser.companyId,
        performedByUserId: req.user?.id,
        previousModules,
        requestedMenuModuleIds: requestedModules,
        allowedModules: persistedModules,
      },
    });

    res.json({
      success: true,
      userId,
      allowedModules: persistedModules,
      data: { userId, allowedModules: persistedModules },
    });
  }),

  // DELETE /api/users/:id
  deleteUser: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const userToDelete = await dotnetProxy.getUserById(id, req.headers.authorization);
    const result = await dotnetProxy.deleteUser(id, req.user, req.headers.authorization);
    if (!result) {
      return res.status(404).json({ message: 'User not found' });
    }
    auditService.log({
      action: 'DELETE_USER',
      actionLabel: 'Eliminación de Cliente',
      entityType: 'USER',
      entityId: `USR-${id}`,
      description: `El usuario "${userToDelete?.fullName || id}" fue eliminado del sistema y revocado de sus plataformas`,
      performedBy: req.user?.name || req.user?.fullName || 'Admin',
      userEmail: req.user?.email || 'admin@cuadreenv.com',
      ipAddress: (req.ip || req.socket?.remoteAddress || '127.0.0.1') as string,
      severity: 'CRITICAL',
      status: 'WARNING',
      details: { id, email: userToDelete?.email, company: userToDelete?.companyName }
    });
    res.json(result);
  }),

  // POST /api/users/:id/reset-password
  resetPassword: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const result = await dotnetProxy.resetPassword(id, req.body, req.user, req.headers.authorization);
    auditService.log({
      action: 'RESET_PASSWORD',
      actionLabel: 'Restablecimiento de Contraseña',
      entityType: 'SECURITY',
      entityId: `USR-${id}`,
      description: `Contraseña restablecida administrativamente para usuario ID #${id}`,
      performedBy: req.user?.name || req.user?.fullName || 'Admin',
      userEmail: req.user?.email || 'admin@cuadreenv.com',
      ipAddress: (req.ip || req.socket?.remoteAddress || '127.0.0.1') as string,
      severity: 'HIGH',
      details: { userId: id }
    });
    res.json(result);
  }),

  // GET /api/users/deleted - locally archived deleted users
  getDeletedUsers: asyncHandler(async (req: Request, res: Response) => {
    const result = await dotnetProxy.getDeletedUsers(req.query);
    res.json(result);
  }),

  getSuperUsers: asyncHandler(async (req: Request, res: Response) => {
    const result = await dotnetProxy.getSuperUsers(req.headers.authorization);
    res.json(result);
  }),

  createSuperAdmin: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await dotnetProxy.createSuperAdmin(req.body, req.user);
    res.status(201).json(result);
  }),

  updateSuperAdmin: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.userId || req.params.id;
    const result = await dotnetProxy.updateSuperAdmin(id, req.body, req.user);
    res.json(result);
  }),

  addSuperUser: asyncHandler(async (req: Request, res: Response) => {
    const result = await dotnetProxy.addSuperUser(req.body.userId, req.headers.authorization);
    res.status(201).json(result);
  }),

  removeSuperUser: asyncHandler(async (req: Request, res: Response) => {
    const result = await dotnetProxy.removeSuperUser(req.params.userId, req.headers.authorization);
    res.json(result);
  }),

  // GET /api/users/stats - global user counts
  getUserStats: asyncHandler(async (req: Request, res: Response) => {
    const result = await dotnetProxy.getUserStats(req.headers.authorization);
    res.json(result);
  }),

  // GET /api/users/:id/payments
  getUserPayments: asyncHandler(async (req: Request, res: Response) => {
    const result = await dotnetProxy.getUserPayments(req.params.id);
    res.json(result);
  }),

  // POST /api/users/:id/payments
  recordUserPayment: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await dotnetProxy.recordPayment(req.params.id, req.body, req.user);
    auditService.log({
      action: 'RECORD_PAYMENT',
      actionLabel: 'Registro de Cobro',
      entityType: 'PAYMENT',
      entityId: result?.id,
      description: `Cobro de $${result?.amount} ${result?.currency || 'USD'} registrado para el usuario #${req.params.id}`,
      performedBy: req.user?.name || 'Admin',
      userEmail: req.user?.email || 'admin@cuadreenv.com',
      severity: 'INFO',
      details: { amount: result?.amount, method: result?.method, reference: result?.reference }
    });
    res.status(201).json(result);
  }),

  // GET /api/users/payments/all
  getAllPayments: asyncHandler(async (req: Request, res: Response) => {
    const result = dotnetProxy.getAllPayments(req.query);
    res.json(result);
  }),

  // POST /api/users/:id/send-invoice
  sendInvoice: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const user = await dotnetProxy.getUserById(id, req.headers.authorization);
    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    const { invoiceNumber, projects, totalAmount, currency, periodCovered, paymentStatus, customNotes } = req.body;
    const invoiceNum = invoiceNumber || `INV-${Math.floor(10000 + Math.random() * 90000)}`;
    const result = await emailService.sendInvoiceEmail({
      to: user.email,
      fullName: user.fullName,
      userName: user.userName,
      companyName: user.companyName,
      invoiceNumber: invoiceNum,
      projects: projects || user.assignedProjects || [],
      totalAmount: totalAmount ?? user.plan?.price ?? 0,
      currency: currency || user.plan?.currency || 'USD',
      periodCovered: periodCovered || `Período ${new Date().toLocaleString('es-ES', { month: 'long', year: 'numeric' })}`,
      paymentStatus: paymentStatus || (user.plan?.status === 'paid' ? 'paid' : 'pending'),
      customNotes: customNotes || ''
    });

    auditService.log({
      action: 'SEND_INVOICE',
      actionLabel: 'Factura Enviada por Email',
      entityType: 'INVOICE',
      entityId: invoiceNum,
      description: `Factura ${invoiceNum} por $${totalAmount || user.plan?.price} despachada por Gmail a ${user.email}`,
      performedBy: req.user?.name || 'Admin',
      userEmail: req.user?.email || 'admin@cuadreenv.com',
      severity: 'INFO',
      details: { invoiceNum, to: user.email, amount: totalAmount }
    });

    res.json({ success: true, invoiceNumber: invoiceNum, result });
  }),

  // POST /api/users/login-sync - Sincroniza IP y sesión desde SaaS hacia USM en tiempo real
  syncLogin: asyncHandler(async (req: Request, res: Response) => {
    const { userId, email, ipAddress, userAgent, companyId } = req.body;
    const clientIp = (ipAddress || req.ip || req.socket.remoteAddress || '179.52.144.82') as string;
    const result = await dotnetProxy.syncSessionLogin({
      userId,
      email,
      ipAddress: clientIp,
      userAgent: userAgent || req.headers['user-agent'],
      companyId
    });

    auditService.log({
      action: 'USER_LOGIN',
      actionLabel: 'Inicio de Sesión en SaaS',
      entityType: 'USER',
      entityId: `USR-${result.userId || email}`,
      description: `Usuario ${email || result.userId} inició sesión en CuadreEnv SaaS desde IP ${clientIp}`,
      performedBy: email || 'SaaS Client',
      userEmail: email || 'usuario@cuadreenv.com',
      ipAddress: clientIp,
      severity: 'INFO',
      details: { clientIp, userAgent: userAgent || req.headers['user-agent'], syncedAt: new Date().toISOString() }
    });

    res.json({ success: true, ...result });
  }),

  // GET /api/users/my-companies o /api/users/user-companies
  getMyCompanies: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const callerId = Number(req.user?.id || req.user?.userId || req.user?.sub);
    if (!Number.isSafeInteger(callerId) || callerId <= 0) {
      return res.status(401).json({ success: false, message: 'Usuario no autenticado.' });
    }
    const companies = await dotnetProxy.getUserCompanies(callerId);
    res.json({ success: true, data: companies, companies });
  }),

  // GET /api/users/:id/companies
  getUserCompanies: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const targetId = Number(req.params.id);
    if (!Number.isSafeInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ success: false, message: 'ID de usuario inválido.' });
    }
    const companies = await dotnetProxy.getUserCompanies(targetId);
    res.json({ success: true, data: companies, companies });
  }),

  // POST /api/users/:id/companies
  assignUserCompany: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const targetId = Number(req.params.id);
    const { companyId, role, isDefault } = req.body || {};
    if (!Number.isSafeInteger(targetId) || targetId <= 0 || !Number.isSafeInteger(Number(companyId)) || Number(companyId) <= 0) {
      return res.status(400).json({ success: false, message: 'Datos de usuario o empresa inválidos.' });
    }

    await dotnetProxy.assignUserCompany(targetId, Number(companyId), role || 'Employee', Boolean(isDefault), req.user?.name || 'Admin');
    auditService.log({
      action: 'USER_COMPANY_ASSIGNED',
      actionLabel: 'Empresa Asignada a Usuario',
      entityType: 'USER',
      entityId: `USR-${targetId}`,
      description: `Usuario ${targetId} asignado explícitamente a empresa ${companyId} con rol ${role || 'Employee'}`,
      performedBy: req.user?.name || 'Admin',
      userEmail: req.user?.email || 'admin@cuadreenv.com',
      severity: 'INFO',
      details: { targetUserId: targetId, companyId, role, isDefault }
    });

    const updated = await dotnetProxy.getUserCompanies(targetId);
    res.json({ success: true, message: 'Empresa asignada exitosamente.', companies: updated });
  }),

  // DELETE /api/users/:id/companies/:companyId
  revokeUserCompany: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const targetId = Number(req.params.id);
    const companyId = Number(req.params.companyId);
    if (!Number.isSafeInteger(targetId) || targetId <= 0 || !Number.isSafeInteger(companyId) || companyId <= 0) {
      return res.status(400).json({ success: false, message: 'Parámetros de usuario o empresa inválidos.' });
    }

    await dotnetProxy.revokeUserCompany(targetId, companyId, req.user?.name || 'Admin');
    auditService.log({
      action: 'USER_COMPANY_REVOKED',
      actionLabel: 'Membresía Tenant Revocada',
      entityType: 'SECURITY',
      entityId: `USR-${targetId}-COMP-${companyId}`,
      description: `Membresía de usuario ${targetId} en empresa ${companyId} revocada (Active=false, IsDeleted=true). Sesiones invalidadas inmediatamente.`,
      performedBy: req.user?.name || 'Admin',
      userEmail: req.user?.email || 'admin@cuadreenv.com',
      severity: 'HIGH',
      details: { targetUserId: targetId, companyId }
    });

    const remaining = await dotnetProxy.getUserCompanies(targetId);
    res.json({ success: true, message: 'Membresía revocada y sesiones invalidadas exitosamente.', companies: remaining });
  })
};

export default usersController;
