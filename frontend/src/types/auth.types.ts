import { Department, UserRole } from './enums.types';

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  jobTitle: string;
  role: UserRole;
  department: Department;
  isActive: boolean;
  notifyEmailAlerts: boolean;
  notifyInApp: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  unreadNotificationsCount?: number;
}

export interface DirectoryUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  jobTitle: string;
  role: UserRole;
  department: Department;
}

export interface AuthState {
  user: UserProfile | null;
  accessToken: string | null;
  refreshToken: string | null;
}

export interface LoginResponseData {
  user: UserProfile;
  accessToken: string;
  refreshToken: string;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  actionUrl: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
  actor: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
  } | null;
}
