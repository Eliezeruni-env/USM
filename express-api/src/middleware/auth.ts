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
        message: 'Sesión revocada o invalidada por cambio de seguridad.'
      });
    }
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Token de autenticación inválido o expirado.'
    });
  }
}

export function requireRole(role: string) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `Acceso denegado: se requiere rol ${role}.`
      });
    }
    next();
  };
}
