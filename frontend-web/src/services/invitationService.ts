import { api } from './api';
import { API_ENDPOINTS } from '../constants/apiEndpoints';
import type { 
  RiderInvitation, 
  SendInvitationData, 
  InvitationFilters,
  InvitationListResponse 
} from '../types/invitation';

interface ApiResponse<T> {
  StatusCode: number;
  IsSuccess: boolean;
  ErrorMessage: any;
  Result: T;
}

export const invitationService = {
  /**
   * Send a rider invitation
   */
  sendInvitation: async (invitationData: SendInvitationData): Promise<{ message: string }> => {
    const response = await api.post<ApiResponse<{ message: string }>>(
      API_ENDPOINTS.INVITATIONS.SEND,
      invitationData
    );
    
    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to send invitation');
    }
    return response.data.Result;
  },

  /**
   * Get list of invitations with optional filters
   */
  getInvitations: async (filters?: InvitationFilters): Promise<InvitationListResponse> => {
    const params = new URLSearchParams();
    
    if (filters?.status) params.append('status', filters.status);

    const response = await api.get<ApiResponse<InvitationListResponse>>(
      `${API_ENDPOINTS.INVITATIONS.LIST}?${params.toString()}`
    );
    
    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to fetch invitations');
    }
    return response.data.Result;
  },

  /**
   * Get invitation details by ID
   */
  getInvitationDetail: async (invitationId: number): Promise<RiderInvitation> => {
    const response = await api.get<ApiResponse<RiderInvitation>>(
      API_ENDPOINTS.INVITATIONS.DETAIL(invitationId)
    );
    
    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to fetch invitation details');
    }
    return response.data.Result;
  },

  /**
   * Revoke a pending invitation
   */
  revokeInvitation: async (invitationId: number): Promise<{ message: string; invitation_id: number }> => {
    const response = await api.post<ApiResponse<{ message: string; invitation_id: number }>>(
      API_ENDPOINTS.INVITATIONS.REVOKE(invitationId)
    );
    
    if (!response.data.IsSuccess) {
      throw new Error(response.data.ErrorMessage || 'Failed to revoke invitation');
    }
    return response.data.Result;
  },
};
