import api from './api';

const TOKEN_KEY = 'accessToken';
const USER_KEY = 'cuadreenv_user';
const EXPLICIT_LOGOUT_KEY = 'cuadreenv_explicit_logout';

export interface LoginCredentials {
  username?: string;
  email?: string;
  password?: string;
}

export const authService = {
  async login(credentials: LoginCredentials) {
    sessionStorage.removeItem(EXPLICIT_LOGOUT_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem('refreshToken');
    sessionStorage.removeItem(USER_KEY);

    const response = await api.post('/auth/login', credentials);
    if (response.data?.token) {
      sessionStorage.setItem(TOKEN_KEY, response.data.token);
      if (response.data?.refreshToken) {
        sessionStorage.setItem('refreshToken', response.data.refreshToken);
      }
      sessionStorage.setItem(USER_KEY, JSON.stringify(response.data.user));
      window.dispatchEvent(new Event('auth:login'));
    }
    return response.data;
  },

  async getMe() {
    const response = await api.get('/auth/me');
    return response.data;
  },

  async impersonateUser(targetUserId: number | string) {
    const response = await api.post('/auth/impersonate', { targetUserId });
    return response.data;
  },

  async forgotPassword(identifier: string) {
    const response = await api.post('/auth/forgot-password', { identifier });
    return response.data;
  },

  async verifyResetToken(token: string) {
    const response = await api.post('/auth/verify-reset-token', { token });
    return response.data;
  },

  async resetPassword(token: string, newPassword: string) {
    const response = await api.post('/auth/reset-password', { token, newPassword });
    return response.data;
  },

  // ==========================================================================
  // MFA / 2FA (TOTP)
  // ==========================================================================

  async validateLogin2FA(mfaToken: string, code: string) {
    const response = await api.post('/auth/2fa/validate-login', { mfaToken, code });
    if (response.data?.token) {
      sessionStorage.setItem(TOKEN_KEY, response.data.token);
      if (response.data?.refreshToken) {
        sessionStorage.setItem('refreshToken', response.data.refreshToken);
      }
      sessionStorage.setItem(USER_KEY, JSON.stringify(response.data.user));
      window.dispatchEvent(new Event('auth:login'));
    }
    return response.data;
  },

  async getTwoFactorStatus() {
    const response = await api.get('/auth/2fa/status');
    return response.data;
  },

  async setupTwoFactor() {
    const response = await api.post('/auth/2fa/setup');
    return response.data;
  },

  async verifyAndEnableTwoFactor(setupToken: string, code: string) {
    const response = await api.post('/auth/2fa/verify-and-enable', { setupToken, code });
    return response.data;
  },

  async disableTwoFactor(password: string, code?: string) {
    const response = await api.post('/auth/2fa/disable', { password, code });
    return response.data;
  },

  logout() {
    sessionStorage.setItem(EXPLICIT_LOGOUT_KEY, '1');
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem('refreshToken');
    sessionStorage.removeItem(USER_KEY);
    window.dispatchEvent(new Event('auth:logout'));
  },

  getCurrentUser() {
    try {
      const stored = sessionStorage.getItem(USER_KEY);
      return stored ? JSON.parse(stored) : {
        name: 'UserManagement Admin',
        role: 'Admin',
        email: 'admin@cuadre.com'
      };
    } catch (_) {
      return {
        name: 'UserManagement Admin',
        role: 'Admin',
        email: 'admin@cuadre.com'
      };
    }
  }
};
