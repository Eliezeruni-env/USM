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
