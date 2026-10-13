import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authenticateJwt } from '../middleware/auth';

const router = Router();

router.post('/login', authController.login);
router.post('/refresh', authController.refreshToken);
router.post('/revoke', authController.revokeToken);
router.get('/me', authenticateJwt, authController.getMe);
router.get('/me/modules', authenticateJwt, authController.getMeModules);

export default router;
