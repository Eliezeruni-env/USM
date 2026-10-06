import { Router } from 'express';
import { usersController } from '../controllers/users.controller';

const router = Router();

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

// GET /api/users/:id - detail
router.get('/:id', usersController.getUserById);

// POST /api/users - create
router.post('/', usersController.createUser);

// PUT /api/users/:id - full update
router.put('/:id', usersController.updateUser);

// PATCH /api/users/:id/status - toggle active/inactive
router.patch('/:id/status', usersController.toggleUserStatus);

// DELETE /api/users/:id - remove user access
router.delete('/:id', usersController.deleteUser);

// POST /api/users/:id/reset-password - reset password
router.post('/:id/reset-password', usersController.resetPassword);

// POST /api/users/:id/send-invoice - send digital invoice via Gmail
router.post('/:id/send-invoice', usersController.sendInvoice);

export default router;
