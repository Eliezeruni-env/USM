// ============================================================================
// roles.routes.ts - Rutas REST para Roles y Módulos Canónicos
// CuadreEnv USM - Unified SaaS & User Management Platform
// ============================================================================

import { Router } from 'express';
import { rolesController } from '../controllers/roles.controller';

const router = Router();

// Catálogo Canónico Oficial (Módulos y Permisos del SaaS)
router.get('/modules', rolesController.getModules);

// CRUD de Roles
router.get('/', rolesController.getRoles);
router.get('/:id', rolesController.getRoleById);
router.post('/', rolesController.createRole);
router.put('/:id', rolesController.updateRole);
router.delete('/:id', rolesController.deleteRole);

export default router;
