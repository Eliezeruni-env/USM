// ============================================================================
// roles.controller.ts - Controlador de Roles, Permisos y Módulos Canónicos
// CuadreEnv USM - Unified SaaS & User Management Platform
// ============================================================================

import { Request, Response } from 'express';
import { rbacService } from '../services/rbac.service';
import { auditService } from '../services/audit.service';
import { AuthenticatedRequest } from '../types';

export const rolesController = {
  // GET /api/roles - Listar roles (Filtrables por empresa o globales)
  getRoles(req: AuthenticatedRequest, res: Response) {
    try {
      const queryCompanyId = req.query.companyId ? Number(req.query.companyId) : undefined;
      // Si el usuario autenticado pertenece a un tenant y no es SuperAdmin, forzar su companyId
      const effectiveCompanyId = (req.user?.isSuperUser || req.user?.role === 'SuperAdmin')
        ? queryCompanyId
        : (req.user?.companyId || queryCompanyId);

      const roles = rbacService.getRoles(effectiveCompanyId);
      res.json({
        success: true,
        data: roles,
        total: roles.length
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // GET /api/roles/modules o /api/modules - Catálogo Canónico Oficial
  getModules(_req: Request, res: Response) {
    try {
      const modules = rbacService.getCanonicalModules();
      const permissions = rbacService.getCanonicalPermissions();
      res.json({
        success: true,
        modules,
        permissions,
        totalModules: modules.length,
        totalPermissions: permissions.length
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // GET /api/roles/:id
  getRoleById(req: Request, res: Response) {
    try {
      const id = String(req.params.id);
      const role = rbacService.getRoleById(id);
      if (!role) {
        return res.status(404).json({ success: false, message: 'Rol no encontrado' });
      }
      res.json({ success: true, data: role });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // POST /api/roles - Crear Rol Personalizado por Tenant
  createRole(req: AuthenticatedRequest, res: Response) {
    try {
      const { name, description, color, companyId, companyName, modules, permissions } = req.body;

      if (!name || !name.trim()) {
        return res.status(400).json({ success: false, message: 'El nombre del rol es requerido.' });
      }

      // Determinar companyId seguro
      const targetCompanyId = Number(
        companyId || req.user?.companyId || 1
      );

      const newRole = rbacService.createRole({
        name: name.trim(),
        description,
        color,
        companyId: targetCompanyId,
        companyName,
        modules: Array.isArray(modules) ? modules : [],
        permissions: Array.isArray(permissions) ? permissions : []
      });

      auditService.log({
        action: 'CREATE_ROLE',
        actionLabel: 'Creación de Rol Personalizado',
        entityType: 'ROLE',
        entityId: String(newRole.id),
        description: `Rol personalizado "${newRole.name}" creado con ${newRole.modules.length} módulos y ${newRole.permissions.length} permisos para empresa #${newRole.companyId}`,
        performedBy: req.user?.name || req.user?.fullName || 'Admin',
        userEmail: req.user?.email || 'admin@cuadreenv.com',
        severity: 'MEDIUM',
        details: {
          roleId: newRole.id,
          name: newRole.name,
          companyId: newRole.companyId,
          modules: newRole.modules,
          permissions: newRole.permissions
        }
      });

      res.status(201).json({
        success: true,
        message: `Rol personalizado "${newRole.name}" creado con éxito.`,
        data: newRole
      });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  },

  // PUT /api/roles/:id - Modificar Rol
  updateRole(req: AuthenticatedRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const updated = rbacService.updateRole(id, req.body);

      auditService.log({
        action: 'UPDATE_ROLE',
        actionLabel: 'Modificación de Rol',
        entityType: 'ROLE',
        entityId: String(updated.id),
        description: `Permisos y configuración del rol "${updated.name}" actualizados (${updated.modules.length} módulos activos)`,
        performedBy: req.user?.name || req.user?.fullName || 'Admin',
        userEmail: req.user?.email || 'admin@cuadreenv.com',
        severity: 'INFO',
        details: {
          roleId: updated.id,
          modules: updated.modules,
          permissions: updated.permissions
        }
      });

      res.json({
        success: true,
        message: `Rol "${updated.name}" actualizado correctamente.`,
        data: updated
      });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  },

  // DELETE /api/roles/:id - Eliminar Rol Personalizado
  deleteRole(req: AuthenticatedRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const role = rbacService.getRoleById(id);
      if (!role) {
        return res.status(404).json({ success: false, message: 'Rol no encontrado.' });
      }

      rbacService.deleteRole(id);

      auditService.log({
        action: 'DELETE_ROLE',
        actionLabel: 'Eliminación de Rol',
        entityType: 'ROLE',
        entityId: String(id),
        description: `El rol personalizado "${role.name}" fue eliminado del sistema`,
        performedBy: req.user?.name || req.user?.fullName || 'Admin',
        userEmail: req.user?.email || 'admin@cuadreenv.com',
        severity: 'MEDIUM',
        status: 'WARNING',
        details: { roleId: id, name: role.name, companyId: role.companyId }
      });

      res.json({
        success: true,
        message: `Rol "${role.name}" eliminado correctamente.`
      });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  }
};

export default rolesController;
