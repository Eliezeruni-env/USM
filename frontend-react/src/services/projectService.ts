import api from './api';
import { Project } from '../types';

export const projectService = {
  async getProjects(): Promise<Project[]> {
    const response = await api.get('/projects');
    return response.data.data;
  },

  async createProject(data: Partial<Project>): Promise<Project> {
    const response = await api.post('/projects', data);
    return response.data.data;
  },

  async updateProject(id: string, data: Partial<Project>): Promise<Project> {
    const response = await api.put(`/projects/${id}`, data);
    return response.data.data;
  },

  async deleteProject(id: string): Promise<Project> {
    const response = await api.delete(`/projects/${id}`);
    return response.data.data;
  },

  async sendInvoice(userId: number | string, payload: any) {
    const response = await api.post(`/users/${userId}/send-invoice`, payload);
    return response.data;
  }
};
