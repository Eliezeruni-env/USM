export interface ProjectAssignment {
  projectId: string;
  projectName?: string;
  price?: number;
  assignedAt?: string;
  status?: string;
  plan?: string;
  lastPaymentDate?: string;
  [key: string]: any;
}

export interface UserPlan {
  name?: string;
  price?: number;
  currency?: string;
  billingCycle?: string;
  status?: 'paid' | 'grace_period' | 'overdue' | 'suspended' | string;
  nextBillingDate?: string;
  lastPaymentDate?: string;
  daysOverdue?: number;
  amountOwed?: number;
  accessBlocked?: boolean;
  [key: string]: any;
}

export interface User {
  id: number;
  fullName: string;
  userName: string;
  email: string;
  role: string;
  active: boolean;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  identification?: string;
  birthDate?: string;
  gender?: string;
  companyId?: number;
  companyName?: string;
  creationDate?: string;
  createBy?: string;
  modificationDate?: string;
  lastLoginAt?: string;
  assignedProjects?: ProjectAssignment[];
  plan?: UserPlan;
  companies?: Array<{ companyId: number; companyName: string }>;
  isSuperUser?: boolean;
  address?: string;
  city?: string;
  country?: string;
  ipAddress?: string;
  latitude?: number;
  longitude?: number;
  operatingLocation?: string;
  password?: string;
  passwordHash?: string;
  temporaryPassword?: string;
  [key: string]: any;
}

export interface Project {
  id: string;
  name: string;
  shortName?: string;
  description?: string;
  category?: string;
  price: number;
  currency: string;
  badgeColor?: string;
  status?: 'ACTIVE' | 'BETA' | 'COMING_SOON' | string;
  billingCycle?: string;
  features?: string[];
  createdAt?: string;
  [key: string]: any;
}

export interface PaymentItem {
  id: string;
  userId: number | string;
  userName: string;
  companyName: string;
  amount: number;
  currency: string;
  method: string;
  reference?: string;
  projectsCovered: string[];
  date: string;
  notes?: string;
  [key: string]: any;
}

export interface AuditLogItem {
  id: string;
  action: string;
  actionLabel: string;
  entityType: 'USER' | 'PROJECT' | 'PAYMENT' | 'INVOICE' | 'SECURITY' | 'LICENSE';
  entityId?: string | null;
  description: string;
  performedBy: string;
  userEmail: string;
  ipAddress?: string;
  userAgent?: string;
  status: 'SUCCESS' | 'WARNING' | 'FAILED';
  severity: 'INFO' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  timestamp: string;
  details?: Record<string, any>;
  [key: string]: any;
}

export interface AuditStats {
  totalLogs: number;
  criticalActions: number;
  eventsToday: number;
  activeAdmins: number;
  lastEvent: string | null;
}

export interface ToastNotification {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}
