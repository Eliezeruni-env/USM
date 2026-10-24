import api from './api';

export interface CompanyDto {
  id: number;
  name: string;
  rnc?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  planName?: string;
  planPrice?: number;
  maxEmployees?: number;
  maxTerminals?: number;
  expirationDate?: string | null;
  activeTerminalsCount?: number;
  plan?: {
    name: string;
    price: number;
    currency: string;
    status: string;
  };
  active?: boolean;
  isDeleted?: boolean;
  userCount?: number;
  creationDate?: string;
}

export const companyService = {
  async list(): Promise<CompanyDto[]> {
    const response = await api.get('/companies');
    return response.data?.data || response.data || [];
  },

  async get(id: number | string): Promise<CompanyDto> {
    const response = await api.get(`/companies/${id}`);
    return response.data?.data || response.data;
  },

  async create(data: Partial<CompanyDto>): Promise<CompanyDto> {
    const response = await api.post('/companies', data);
    return response.data?.data || response.data?.company || response.data;
  },

  async update(id: number | string, data: Partial<CompanyDto>): Promise<CompanyDto> {
    const response = await api.put(`/companies/${id}`, data);
    return response.data?.data || response.data;
  },

  async toggleStatus(id: number | string, active: boolean): Promise<CompanyDto> {
    const response = await api.put(`/companies/${id}`, { active });
    return response.data?.data || response.data;
  },

  async delete(id: number | string): Promise<{ success: boolean; message: string }> {
    const response = await api.delete(`/companies/${id}`);
    return response.data;
  },

  async getUsers(id: number | string): Promise<any[]> {
    const response = await api.get(`/companies/${id}/users`);
    return response.data?.data || response.data || [];
  }
};
