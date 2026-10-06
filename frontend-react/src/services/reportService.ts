import api from './api';

export const reportService = {
  async getSummary() {
    const response = await api.get('/reports/summary');
    return response.data;
  },

  async getOverdueReport() {
    const response = await api.get('/reports/overdue');
    return response.data;
  },

  async getPayments(params: Record<string, any> = {}) {
    const response = await api.get('/reports/payments', { params });
    return response.data;
  },

  async getClientsReport(params: Record<string, any> = {}) {
    const response = await api.get('/reports/clients', { params });
    return response.data;
  },

  async getProjectsReport(params: Record<string, any> = {}) {
    const response = await api.get('/reports/projects', { params });
    return response.data;
  }
};
