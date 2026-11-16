import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authenticateJwt } from '../middleware/auth';

const router = Router();

router.post('/login', authController.login);
router.post('/refresh', authController.refreshToken);
router.post('/revoke', authController.revokeToken);
router.post('/switch-company', authenticateJwt, authController.switchCompany);
router.get('/my-companies', authenticateJwt, authController.getMyCompanies);
router.get('/user-companies', authenticateJwt, authController.getMyCompanies);

// Recuperación de Contraseña por Usuario (Autoservicio, token 15 min)
router.post('/forgot-password', authController.forgotPassword);
router.post('/verify-reset-token', authController.verifyResetToken);
router.post('/reset-password', authController.resetPasswordWithToken);

// MFA / 2FA (TOTP RFC 6238 & Recovery Codes)
router.post('/2fa/validate-login', authController.validateLogin2FA);
router.get('/2fa/status', authenticateJwt, authController.getTwoFactorStatus);
router.post('/2fa/setup', authenticateJwt, authController.setupTwoFactor);
router.post('/2fa/verify-and-enable', authenticateJwt, authController.verifyAndEnableTwoFactor);
router.post('/2fa/disable', authenticateJwt, authController.disableTwoFactor);

router.get('/me', authenticateJwt, authController.getMe);
router.get('/me/modules', authenticateJwt, authController.getMeModules);
router.post('/change-password', authenticateJwt, authController.changePassword);
router.post('/impersonate', authenticateJwt, authController.impersonate);

// Kill Switch & Heartbeat
router.get('/session-heartbeat', authenticateJwt, authController.sessionHeartbeat);
router.post('/session-heartbeat', authenticateJwt, authController.sessionHeartbeat);
router.get('/session-stream', authController.streamSessionEvents);

// Límite de terminales simultáneas por plan
router.post('/terminal/open', authenticateJwt, authController.openTerminalSession);
router.post('/terminal/close', authenticateJwt, authController.closeTerminalSession);
router.get('/terminal/sessions', authenticateJwt, authController.getTerminalSessions);
router.post('/terminal/heartbeat', authenticateJwt, authController.terminalHeartbeat);

export default router;

