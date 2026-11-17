export type UserRole = 'student' | 'admin';

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  collegeName?: string;
  department?: string;
  graduationYear?: number;
  createdAt: string;
}

export interface HealthCheckResponse {
  status: string;
  app_name: string;
  version: string;
  environment: string;
  database: string;
  timestamp: string;
}

export interface ApiError {
  detail: string;
}
