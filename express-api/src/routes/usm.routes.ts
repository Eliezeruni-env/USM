import { Router } from 'express';
import { authenticateJwt } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';
import { getUsers, createUser, assignProjectsToUser } from '../controllers/usmUsers.controller';
import { getProjects, createProject } from '../controllers/usmProjects.controller';
import { getPayments, createPayment } from '../controllers/usmPayments.controller';

const router = Router();

// Middleware to check if user is admin
const requireAdmin = (req: AuthenticatedRequest, res: any, next: any) => {
  const role = req.user?.role;
  if (role === 'Admin' || role === 'SuperUser' || req.user?.isSuperUser) {
    return next();
  }
  return res.status(403).json({ error: 'Forbidden: Admin access required' });
};

// Protect USM routes with native JWT and Admin check
router.use(authenticateJwt as any, requireAdmin);

// Users
router.get('/users', getUsers);
router.post('/users', createUser);
router.patch('/users/:id/projects', assignProjectsToUser);

// Projects
router.get('/projects', getProjects);
router.post('/projects', createProject);

// Payments
router.get('/payments', getPayments);
router.post('/payments', createPayment);

export default router;
