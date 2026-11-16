import { Router } from 'express';
import { usersController } from '../controllers/users.controller';
import { authenticateJwt } from '../middleware/auth';

const router = Router();

// GET /api/users/my-companies o /api/users/user-companies (Devuelve ÚNICA Y EXCLUSIVAMENTE membresías activas en UserCompanies)
router.get('/my-companies', authenticateJwt, usersController.getMyCompanies);
router.get('/user-companies', authenticateJwt, usersController.getMyCompanies);

// GET /api/users - list with pagination & filters (query params)
router.get('/deleted', usersController.getDeletedUsers);
router.get('/stats', usersController.getUserStats);
router.get('/admins', usersController.getAdminUsers);
router.get('/superusers', usersController.getSuperUsers);
router.post('/superusers', usersController.createSuperAdmin);
router.put('/superusers/:userId', usersController.updateSuperAdmin);
router.delete('/superusers/:userId', usersController.removeSuperUser);
router.get('/', usersController.getUsers);

// Pagos
router.get('/payments/all', usersController.getAllPayments);
router.get('/:id/payments', usersController.getUserPayments);
router.post('/:id/payments', usersController.recordUserPayment);

// GET /api/users/exists - check if email or username exists
router.get('/exists', usersController.checkUserExists);

// POST /api/users/login-sync - Sincronización de inicio de sesión e IP desde SaaS
router.post('/login-sync', usersController.syncLogin);

// GET /api/users/:id - detail
router.get('/:id', usersController.getUserById);

// Gestión explícita de empresas por usuario (UserCompanies)
router.get('/:id/companies', authenticateJwt, usersController.getUserCompanies);
router.post('/:id/companies', authenticateJwt, usersController.assignUserCompany);
router.delete('/:id/companies/:companyId', authenticateJwt, usersController.revokeUserCompany);

// POST /api/users - create
router.post('/', usersController.createUser);

// PUT /api/users/:id - full update
router.put('/:id', usersController.updateUser);

// PATCH /api/users/:id/status - toggle active/inactive
router.patch('/:id/status', usersController.toggleUserStatus);

// PATCH /api/users/:id/modules - actualizar modulos permitidos
router.patch('/:id/modules', usersController.updateUserModules);

// DELETE /api/users/:id - remove user access
router.delete('/:id', usersController.deleteUser);

// POST /api/users/:id/reset-password - reset password
router.post('/:id/reset-password', usersController.resetPassword);
router.post('/:id/password', usersController.resetPassword);
router.put('/:id/password', usersController.resetPassword);

// POST /api/users/:id/send-invoice - send digital invoice via Gmail
router.post('/:id/send-invoice', usersController.sendInvoice);

export default router;
