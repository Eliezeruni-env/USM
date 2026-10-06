import api from './api';

export const paymentService = {
  async getUserPayments(userId: number | string) {
    const response = await api.get(`/users/${userId}/payments`);
    return response.data;
  },

  async recordPayment(userId: number | string, paymentData: any) {
    const response = await api.post(`/users/${userId}/payments`, paymentData);
    return response.data;
  },

  async getAllPayments(params: Record<string, any> = {}) {
    const response = await api.get('/users/payments/all', { params });
    return response.data;
  }
};
