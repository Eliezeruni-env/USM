import api from './api';

export const auditService = {
  async verifyAccess(credentials: { username?: string; password?: string }) {
    const response = await api.post('/audit/verify-access', credentials);
    return response.data;
  },

  async getLogs(params: Record<string, any> = {}) {
    const response = await api.get('/audit', { params });
    return response.data;
  },

  async getStats() {
    const response = await api.get('/audit/stats');
    return response.data;
  },

  async logEvent(eventData: Record<string, any>) {
    const response = await api.post('/audit/log', eventData);
    return response.data;
  }
};
