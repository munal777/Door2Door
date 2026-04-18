import { apiClient } from './api.client';
import { ApiResponse, User } from '@/types/api';

export interface UpdateProfilePayload {
  first_name: string;
  last_name: string;
  phone_number: string;
}

export const profileService = {
  updateProfile: async (data: UpdateProfilePayload): Promise<ApiResponse<User>> => {
    return apiClient.patch('/accounts/consumer/profile/', data);
  },
};
