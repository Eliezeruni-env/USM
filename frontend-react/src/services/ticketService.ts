import api from './api';

export const ticketService = {
  async list(params: Record<string, any> = {}) {
    const response = await api.get('/tickets', { params });
    return response.data;
  },

  async getById(id: string | number) {
    const response = await api.get(`/tickets/${id}`);
    return response.data;
  },

  async create(ticketData: any) {
    const response = await api.post('/tickets', ticketData);
    return response.data;
  },

  async update(id: string | number, updateData: any) {
    const response = await api.patch(`/tickets/${id}`, updateData);
    return response.data;
  },

  async addResponse(id: string | number, responseData: any) {
    const response = await api.post(`/tickets/${id}/responses`, responseData);
    return response.data;
  }
};
