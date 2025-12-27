// Standard API response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Success response helper
export function successResponse<T>(data: T, message?: string): ApiResponse<T> {
  return {
    success: true,
    data,
    message,
  };
}

// Error response helper
export function errorResponse(error: string, message?: string): ApiResponse {
  return {
    success: false,
    error,
    message,
  };
}

// User roles
export type UserRole = "patient" | "doctor" | "admin";

// JWT payload type
export interface JwtPayload {
  id: number;
  email: string;
  role: UserRole;
  student_id: string;
}

// Auth user type (attached to request context)
export interface AuthUser {
  id: number;
  email: string;
  role: UserRole;
}
