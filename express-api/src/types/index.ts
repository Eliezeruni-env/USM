import { Request } from 'express';

export interface AuthenticatedUser {
  id: number | string;
  userId?: number | string;
  sub?: string;
  name?: string;
  fullName?: string;
  email: string;
  role: string;
  companyId?: number | null;
  CompanyId?: number | null;
  tenantId?: number | null;
  TenantId?: number | null;
  companyName?: string | null;
  isSuperAdmin?: boolean;
  isSuperUser?: boolean;
  canCreateEmployees?: boolean;
  modules?: string[];
  allowedModules?: string[];
  permissions?: string[];
  Permissions?: string[];
  PermissionsJson?: string;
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
  canCreateEmployees?: boolean;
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
