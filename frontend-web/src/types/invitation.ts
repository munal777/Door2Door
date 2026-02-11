// Rider Invitation Types
export interface RiderInvitation {
  id: number;
  rider_email: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  invited_at: string;
  expires_at: string;
  accepted_at?: string;
  invited_by_name: string;
  time_remaining_hours: number;
}

export interface SendInvitationData {
  rider_email: string;
}

export interface InvitationFilters {
  status?: 'pending' | 'accepted' | 'expired' | 'revoked';
}

export interface InvitationListResponse {
  count: number;
  invitations: RiderInvitation[];
}
