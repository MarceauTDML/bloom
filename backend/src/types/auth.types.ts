import { Department, UserRole } from '@prisma/client';

export interface JwtAccessPayload {
  sub: string;
  email: string;
  role: UserRole;
  department: Department;
  type: 'access';
}

export interface JwtRefreshPayload {
  sub: string;
  tokenId: string;
  type: 'refresh';
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  role: UserRole;
  department: Department;
}
