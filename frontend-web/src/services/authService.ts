import api from './api';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';
import type { LoginCredentials, LoginResponse } from '@/types/auth';

export const authService = {
  /**
   * Login user with email and password
   */
  login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>(
      API_ENDPOINTS.ACCOUNTS.AUTH.LOGIN,
      credentials
    );

    // Store tokens if login successful
    if (response.data.IsSuccess && response.data.Result) {
      localStorage.setItem('access_token', response.data.Result.access);
      localStorage.setItem('refresh_token', response.data.Result.refresh);
      localStorage.setItem('user', JSON.stringify(response.data.Result.user));
    }

    return response.data;
  },

  /**
   * Logout user and clear tokens
   */
  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  },

  /**
   * Get current user from local storage
   */
  getCurrentUser: () => {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  /**
   * Get access token
   */
  getAccessToken: () => {
    return localStorage.getItem('access_token');
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated: () => {
    return !!localStorage.getItem('access_token');
  },
};

export default authService;
