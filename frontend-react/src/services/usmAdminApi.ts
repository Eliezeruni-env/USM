import api from './api';
import type { SubscriptionPlan, ProjectFeatureModule, AnalyticsKPIs } from './mockAnalyticsService';

export interface RealtimeAnalyticsResponse {
  kpis: AnalyticsKPIs;
  totals: {
    totalUsers: number;
    totalCompanies: number;
    activeCompanies: number;
    activeTerminals: number;
  };
  dailySeries: Array<{ date: string; activeUsers: number; newSignups: number }>;
  plansCount: number;
  generatedAt: string;
}

export const usmAdminApi = {
  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    const res = await api.get('/subscription-plans');
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  async createSubscriptionPlan(data: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    const res = await api.post('/subscription-plans', data);
    return res.data?.data;
  },

  async updateSubscriptionPlan(id: string, data: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    const res = await api.put(`/subscription-plans/${encodeURIComponent(id)}`, data);
    return res.data?.data;
  },

  async deleteSubscriptionPlan(id: string): Promise<void> {
    await api.delete(`/subscription-plans/${encodeURIComponent(id)}`);
  },

  async getProjectModules(): Promise<ProjectFeatureModule[]> {
    const res = await api.get('/project-modules');
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  async createProjectModule(data: Partial<ProjectFeatureModule>): Promise<ProjectFeatureModule> {
    const res = await api.post('/project-modules', data);
    return res.data?.data;
  },

  async toggleProjectModule(id: string, projectId: string): Promise<ProjectFeatureModule> {
    const res = await api.patch(`/project-modules/${encodeURIComponent(id)}/toggle`, { projectId });
    return res.data?.data;
  },

  async deleteProjectModule(id: string): Promise<void> {
    await api.delete(`/project-modules/${encodeURIComponent(id)}`);
  },

  async getRealtimeAnalytics(): Promise<RealtimeAnalyticsResponse> {
    const res = await api.get('/analytics/realtime');
    return res.data?.data;
  }
};
