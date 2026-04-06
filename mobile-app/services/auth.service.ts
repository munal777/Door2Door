/**
 * Authentication Service
 * Handles all authentication-related API calls
 */

import { apiClient } from './api.client';
import { API_CONFIG } from './api.config';
import {
  ApiResponse,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  SendOTPRequest,
  ValidateOTPRequest,
  ChangePasswordRequest,
} from '@/types/api';

export const authService = {
  /**
   * Register a new consumer user
   */
  async register(data: RegisterRequest): Promise<ApiResponse<RegisterResponse>> {
    return apiClient.post<RegisterResponse>(API_CONFIG.ENDPOINTS.REGISTER, data);
  },

  /**
   * Login with email and password
   */
  async login(data: LoginRequest): Promise<ApiResponse<LoginResponse>> {
    const response = await apiClient.post<LoginResponse>(
      API_CONFIG.ENDPOINTS.LOGIN,
      data
    );
    
    // If login successful, save the access token
    if (response.IsSuccess && response.Result?.access) {
      apiClient.setAccessToken(response.Result.access);
    }
    
    return response;
  },

  /**
   * Send OTP to email for password reset
   */
  async sendOTP(data: SendOTPRequest): Promise<ApiResponse<{ message: string }>> {
    return apiClient.post(API_CONFIG.ENDPOINTS.SEND_OTP, data);
  },

  /**
   * Validate OTP code
   */
  async validateOTP(data: ValidateOTPRequest): Promise<ApiResponse<{ message: string }>> {
    return apiClient.post(API_CONFIG.ENDPOINTS.VALIDATE_OTP, data);
  },

  /**
   * Change password with OTP
   */
  async changePassword(data: ChangePasswordRequest): Promise<ApiResponse<{ message: string }>> {
    return apiClient.post(API_CONFIG.ENDPOINTS.CHANGE_PASSWORD, data);
  },

  /**
   * Logout - clear tokens
   */
  logout() {
    apiClient.setAccessToken(null);
  },

  /**
   * Validate stored token by calling an authenticated endpoint
   */
  async validateToken(): Promise<ApiResponse<unknown>> {
    return apiClient.get<unknown>(API_CONFIG.ENDPOINTS.SAVED_ADDRESSES);
  },
};
