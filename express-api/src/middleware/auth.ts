import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { AuthenticatedRequest, AuthenticatedUser } from '../types';
import { sessionService } from '../services/session.service';

export const JWT_SECRET = config.jwtSecret;

export function authenticateJwt(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Debes iniciar sesión en UserManagement.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthenticatedUser;
    if (sessionService.isTokenRevoked(token, decoded as any)) {
      return res.status(401).json({
        success: false,
        code: 'SESSION_REVOKED',
        errorCode: 'SESSION_REVOKED',
        message: 'Sesión revocada o invalidada por cambio de seguridad o suspensión del tenant.'
      });
    }

    // Normalizar claims multi-tenant garantizando companyId y tenantId
    const decodedAny = decoded as any;
    const effectiveCompanyId =
      decodedAny.companyId !== undefined && decodedAny.companyId !== null
        ? Number(decodedAny.companyId)
        : (decodedAny.CompanyId !== undefined && decodedAny.CompanyId !== null
            ? Number(decodedAny.CompanyId)
            : (decodedAny.tenantId !== undefined && decodedAny.tenantId !== null
                ? Number(decodedAny.tenantId)
                : (decodedAny.TenantId !== undefined && decodedAny.TenantId !== null
                    ? Number(decodedAny.TenantId)
                    : null)));

    decodedAny.companyId = effectiveCompanyId;
    decodedAny.CompanyId = effectiveCompanyId;
    decodedAny.tenantId = effectiveCompanyId;
    decodedAny.TenantId = effectiveCompanyId;

    req.user = decodedAny;
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Token de autenticación inválido o expirado.'
    });
  }
}

export function requireRole(role: string | string[]) {
  const roles = Array.isArray(role) ? role.map(r => r.toLowerCase()) : [role.toLowerCase()];
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Usuario no autenticado.' });
    }
    const currentRole = (req.user.role || '').toLowerCase();
    const isSuper = !!(req.user as any).isSuperUser || currentRole === 'superadmin';
    if (isSuper || roles.includes(currentRole)) {
      return next();
    }
    return res.status(403).json({
      success: false,
      message: `Acceso denegado: se requiere uno de los siguientes roles: ${Array.isArray(role) ? role.join(', ') : role}.`
    });
  };
}

export function requirePermission(...permissions: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Usuario no autenticado.' });
    }
    const userAny = req.user as any;
    const isSuper = !!userAny.isSuperUser || (userAny.role || '').toLowerCase() === 'superadmin';
    if (isSuper) {
      return next();
    }

    const userPerms: string[] = Array.isArray(userAny.permissions)
      ? userAny.permissions
      : (Array.isArray(userAny.Permissions) ? userAny.Permissions : []);

    if (userPerms.includes('*') || userPerms.includes('all')) {
      return next();
    }

    const hasAnyPerm = permissions.some(requiredPerm => {
      if (userPerms.includes(requiredPerm)) return true;
      // Compatibilidad con wildcard de módulo ej. "sales:*" o "sales:view"
      const [mod] = requiredPerm.split(/[:.]/);
      return userPerms.includes(`${mod}:*`) || userPerms.includes(`${mod}:create`);
    });

    if (hasAnyPerm) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: `Acceso denegado: no posee el permiso requerido (${permissions.join(' o ')}).`
    });
  };
}

export function requireCompanyAccess(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Usuario no autenticado.' });
  }
  const userAny = req.user as any;
  const isSuper = !!userAny.isSuperUser || (userAny.role || '').toLowerCase() === 'superadmin';
  if (isSuper) {
    return next();
  }

  const requestedCompanyId =
    req.params.companyId ||
    req.params.id ||
    req.query.companyId ||
    req.headers['x-company-id'];

  if (
    requestedCompanyId !== undefined &&
    requestedCompanyId !== null &&
    Number(requestedCompanyId) > 0 &&
    Number(userAny.companyId) !== Number(requestedCompanyId)
  ) {
    return res.status(403).json({
      success: false,
      message: 'Acceso denegado: aislamiento multi-tenant violado. No tiene permisos sobre esta empresa.'
    });
  }

  next();
}

export function requireModule(...requiredModules: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Usuario no autenticado.' });
    }
    const userAny = req.user as any;
    const isSuper = !!userAny.isSuperUser || (userAny.role || '').toLowerCase() === 'superadmin';
    if (isSuper) {
      return next();
    }

    const assignedModules: string[] = Array.isArray(userAny.allowedModules)
      ? userAny.allowedModules
      : (Array.isArray(userAny.modules) ? userAny.modules : []);

    if (assignedModules.includes('*') || assignedModules.includes('all') || assignedModules.includes('ALL')) {
      return next();
    }

    const hasAnyModule = requiredModules.some(mod =>
      assignedModules.some(m => m.toLowerCase() === mod.toLowerCase())
    );

    if (hasAnyModule) {
      return next();
    }

    return res.status(403).json({
      success: false,
      code: 'MODULE_NOT_ASSIGNED',
      errorCode: 'MODULE_NOT_ASSIGNED',
      message: `Acceso denegado: su cuenta no tiene contratado o habilitado el módulo requerido (${requiredModules.join(' o ')}).`,
      requiredModules,
      assignedModules
    });
  };
}
