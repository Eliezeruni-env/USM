import api from './api';

export interface LeadItem {
  id: number;
  createdAt: string;
  updatedAt: string;
  status: 'new' | 'contacted' | 'qualified' | 'proposal' | 'won' | 'lost';
  fullName: string;
  email: string;
  phone: string;
  jobRole?: string | null;
  companyName: string;
  rnc?: string | null;
  businessType: string;
  branches?: string | null;
  registers?: string | null;
  city?: string | null;
  modules: string[];
  currentSystem?: string | null;
  timeline?: string | null;
  contactPref?: string | null;
  message?: string | null;
  notes?: string | null;
  assignedTo?: string | null;
  source?: string | null;
  utm?: any;
}

export interface LeadStats {
  total: number;
  last7Days: number;
  byStatus: Record<string, number>;
  byBusinessType: Array<{ type: string; count: number }>;
}

export interface LeadListResponse {
  total: number;
  items: LeadItem[];
  page: number;
  pageSize: number;
  totalPages: number;
}

export const ticketService = {
  async list(params: Record<string, any> = {}): Promise<LeadListResponse> {
    const response = await api.get('/tickets', { params });
    return response.data;
  },

  async getStats(): Promise<LeadStats | null> {
    try {
      const response = await api.get('/tickets/stats');
      return response.data?.data || response.data;
    } catch (err) {
      console.warn('Error fetching lead stats:', err);
      return null;
    }
  },

  async getById(id: string | number): Promise<LeadItem> {
    const response = await api.get(`/tickets/${id}`);
    return response.data?.data || response.data;
  },

  async update(id: string | number, updateData: { status?: string; notes?: string; assignedTo?: string }) {
    const response = await api.patch(`/tickets/${id}`, updateData);
    return response.data?.data || response.data;
  },

  async sendEmail(id: string | number, data: { to: string; subject: string; message: string }) {
    const response = await api.post(`/tickets/${id}/send-email`, data);
    return response.data;
  },

  async create(leadData: any) {
    const response = await api.post('/tickets', leadData);
    return response.data?.data || response.data;
  }
};
