import api from './api';

export const userService = {
  async list(params: Record<string, any> = {}) {
    const response = await api.get('/users', { params });
    return response.data;
  },

  async listDeleted(params: Record<string, any> = {}) {
    const response = await api.get('/users/deleted', { params });
    return response.data;
  },

  async getStats() {
    const response = await api.get('/users/stats');
    return response.data;
  },

  async listSuperUsers() {
    const response = await api.get('/users/superusers');
    return response.data;
  },

  async listAdmins(companyId?: number) {
    const params = companyId ? { companyId } : {};
    const response = await api.get('/users/admins', { params });
    return response.data?.data || response.data;
  },

  async createSuperAdmin(data: { name: string; email: string; username: string; password?: string; companyId?: number | null }) {
    const response = await api.post('/users/superusers', data);
    return response.data;
  },

  async updateSuperAdmin(userId: number | string, data: { name?: string; email?: string; username?: string; password?: string; companyId?: number | null }) {
    const response = await api.put(`/users/superusers/${userId}`, data);
    return response.data;
  },

  async addSuperUser(userId: number | string) {
    const response = await api.post('/users/superusers', { userId });
    return response.data;
  },

  async removeSuperUser(userId: number | string) {
    const response = await api.delete(`/users/superusers/${userId}`);
    return response.data;
  },

  async getCompanyModules(companyId: number | string) {
    const response = await api.get(`/companies/${companyId}/modules`);
    return response.data;
  },

  async setCompanyModules(companyId: number | string, modules: Array<{ moduleId: string; enabled: boolean }>) {
    const response = await api.post(`/companies/${companyId}/modules`, { modules });
    return response.data;
  },

  async getCompanyProjects(companyId: number | string) {
    const response = await api.get(`/companies/${companyId}/projects`);
    return response.data;
  },

  async setCompanyProjects(companyId: number | string, projectIds: string[]) {
    const response = await api.post(`/companies/${companyId}/projects`, { projectIds });
    return response.data;
  },

  async get(id: number | string) {
    const response = await api.get(`/users/${id}`);
    return response.data?.data || response.data;
  },

  async create(data: any) {
    const response = await api.post('/users', data);
    return response.data;
  },

  async update(id: number | string, data: any) {
    const response = await api.put(`/users/${id}`, data);
    return response.data;
  },

  async updateModules(id: number | string, modules: string[], permissions?: string[], canCreateEmployees?: boolean) {
    const response = await api.patch(`/users/${id}/modules`, {
      allowedModules: modules,
      permissions: permissions || [],
      canCreateEmployees: canCreateEmployees !== undefined ? canCreateEmployees : true
    });
    return response.data;
  },

  async toggleStatus(id: number | string, active: boolean, options?: { reason?: string; notifyEmail?: boolean; notes?: string }) {
    const response = await api.patch(`/users/${id}/status`, { active, ...options });
    return response.data;
  },

  async delete(id: number | string) {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },

  async resetPassword(id: number | string, payload = { sendByEmail: true }) {
    const response = await api.post(`/users/${id}/reset-password`, payload);
    return response.data;
  },

  async existsEmail(email: string, excludeId: number | string | null = null) {
    if (!email) return false;
    const response = await api.get('/users/exists', { params: { email, excludeId } });
    return response.data.exists;
  },

  async existsUsername(username: string, excludeId: number | string | null = null) {
    if (!username) return false;
    const response = await api.get('/users/exists', { params: { username, excludeId } });
    return response.data.exists;
  },

  async getRoles() {
    const response = await api.get('/roles');
    return response.data.data;
  },

  async getCompanies() {
    const response = await api.get('/companies');
    return response.data.data;
  } ,

  async impersonate(userId: number | string) {
    const response = await api.post('/auth/impersonate', { targetUserId: userId });
    return response.data;
  }
};
