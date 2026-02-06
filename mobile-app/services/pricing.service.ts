/**
 * Pricing Service
 * Handles all pricing-related API calls
 */

import { apiClient } from './api.client';
import { API_CONFIG } from './api.config';
import { ApiResponse } from '@/types/api';
import {
  PriceEstimationRequest,
  PriceEstimationResult,
  LocationListResponse,
} from '@/types/pricing';

class PricingService {
  /**
   * Calculate price estimation for a delivery
   */
  async estimatePrice(
    data: PriceEstimationRequest
  ): Promise<ApiResponse<PriceEstimationResult>> {
    return apiClient.post<PriceEstimationResult>(
      API_CONFIG.ENDPOINTS.ESTIMATE_PRICE,
      data
    );
  }

  /**
   * Get list of available locations
   */
  async getLocations(search?: string): Promise<ApiResponse<LocationListResponse[]>> {
    const endpoint = search
      ? `${API_CONFIG.ENDPOINTS.LOCATIONS}?search=${encodeURIComponent(search)}`
      : API_CONFIG.ENDPOINTS.LOCATIONS;
    
    return apiClient.get<LocationListResponse[]>(endpoint);
  }
}

export const pricingService = new PricingService();
