import { Request } from 'express';

export interface AuthenticatedUser {
  id: number | string;
  name?: string;
  fullName?: string;
  email: string;
  role: string;
  companyId?: number;
  companyName?: string;
  isSuperAdmin?: boolean;
  isSuperUser?: boolean;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export interface ProjectAssignment {
  projectId: string;
  projectName?: string;
  assignedAt?: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  lastPaymentDate?: string;
  plan?: string;
}

export interface UserDTO {
  id: number;
  userName: string;
  fullName: string;
  email: string;
  phone?: string;
  active: boolean;
  userType?: string;
  assignedProjects?: ProjectAssignment[];
  roles?: string[];
  companies?: { companyId: number; companyName: string }[];
  address?: string;
  city?: string;
  country?: string;
  ipAddress?: string;
  latitude?: number;
  longitude?: number;
  operatingLocation?: string;
  lastLoginAt?: string;
  createdAt?: string;
}

export interface ProjectDTO {
  id: string;
  name: string;
  shortName?: string;
  description?: string;
  category?: string;
  color?: string;
  price: number;
  currency: string;
  status: 'ACTIVE' | 'BETA' | 'COMING_SOON';
  features: string[];
  createdAt?: string;
}

export interface AuditLogItem {
  id: string;
  action: string;
  actionLabel: string;
  entityType: 'USER' | 'PROJECT' | 'PAYMENT' | 'INVOICE' | 'SECURITY' | 'LICENSE' | 'ROLE';
  entityId?: string | number | null;
  description: string;
  performedBy: string;
  userEmail: string;
  ipAddress?: string;
  userAgent?: string;
  status: 'SUCCESS' | 'FAILED' | 'WARNING';
  severity: 'INFO' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  timestamp: string;
  previousHash?: string;
  currentHash?: string;
  details?: Record<string, any>;
}
