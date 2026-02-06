/**
 * API Response Types
 */

export interface ApiResponse<T = any> {
  StatusCode: number;
  IsSuccess: boolean;
  ErrorMessage: string[] | Record<string, string[]>;
  Result: T;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone_number?: string;
  user_type: 'consumer' | 'courier_staff' | 'rider' | 'admin' | 'superadmin';
  is_verified: boolean;
  is_active: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  access: string;
  refresh: string;
  user: User;
}

export interface RegisterRequest {
  email: string;
  password: string;
  confirm_password: string;
  first_name: string;
  last_name: string;
  phone_number: string;
}

export interface RegisterResponse {
  message: string;
}

export interface SendOTPRequest {
  email: string;
}

export interface ValidateOTPRequest {
  email: string;
  otp: string;
}

export interface ChangePasswordRequest {
  email: string;
  otp: string;
  new_password: string;
}

export interface ErrorDetail {
  field?: string;
  message: string;
}
