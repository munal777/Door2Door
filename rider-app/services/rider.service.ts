/**
 * Rider Service
 * Handles all rider-related API calls
 */

import { apiClient } from './api.client';
import { API_CONFIG } from './api.config';
import {
  ApiResponse,
  RiderRegistrationData,
  RiderRegistrationResponse,
  RiderProfile,
  AvailabilityUpdateRequest,
} from '@/types/api';

export const riderService = {
  /**
   * Register a new rider with documents
   */
  async register(data: RiderRegistrationData): Promise<ApiResponse<RiderRegistrationResponse>> {
    // Create FormData for multipart request
    const formData = new FormData();

    // Add invitation token
    formData.append('invitation_token', data.invitation_token);

    // Add user data
    Object.keys(data.user).forEach((key) => {
      formData.append(`user[${key}]`, (data.user as any)[key]);
    });

    // Add rider personal information
    if (data.date_of_birth) {
      formData.append('date_of_birth', data.date_of_birth);
    }
    if (data.emergency_contact_name) {
      formData.append('emergency_contact_name', data.emergency_contact_name);
    }
    if (data.emergency_contact_phone) {
      formData.append('emergency_contact_phone', data.emergency_contact_phone);
    }

    // Add vehicle information
    formData.append('vehicle_type', data.vehicle_type);
    formData.append('vehicle_number', data.vehicle_number);
    if (data.vehicle_model) {
      formData.append('vehicle_model', data.vehicle_model);
    }
    if (data.vehicle_color) {
      formData.append('vehicle_color', data.vehicle_color);
    }

    // Add documents
    data.documents.forEach((doc, index) => {
      formData.append(`documents[${index}][document_type]`, doc.document_type);
      if (doc.document_number) {
        formData.append(`documents[${index}][document_number]`, doc.document_number);
      }
      
      // Handle file upload
      if ('uri' in doc.uploaded_file) {
        // React Native file
        formData.append(`documents[${index}][uploaded_file]`, {
          uri: doc.uploaded_file.uri,
          name: doc.uploaded_file.name,
          type: doc.uploaded_file.type,
        } as any);
      } else {
        // Web file
        formData.append(`documents[${index}][uploaded_file]`, doc.uploaded_file);
      }
    });

    return apiClient.postWithConfig<RiderRegistrationResponse>(
      API_CONFIG.ENDPOINTS.RIDER_REGISTER,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
  },

  /**
   * Get rider profile
   */
  async getProfile(): Promise<ApiResponse<RiderProfile>> {
    return apiClient.get<RiderProfile>(API_CONFIG.ENDPOINTS.RIDER_PROFILE);
  },

  /**
   * Update rider profile (only allowed fields)
   */
  async updateProfile(data: Partial<RiderProfile>): Promise<ApiResponse<RiderProfile>> {
    return apiClient.patch<RiderProfile>(API_CONFIG.ENDPOINTS.RIDER_PROFILE, data);
  },

  /**
   * Update rider availability status
   */
  async updateAvailability(data: AvailabilityUpdateRequest): Promise<ApiResponse<{ message: string }>> {
    return apiClient.post<{ message: string }>(API_CONFIG.ENDPOINTS.RIDER_AVAILABILITY, data);
  },
};
