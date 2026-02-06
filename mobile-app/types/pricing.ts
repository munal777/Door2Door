/**
 * Pricing API Types
 */

export interface PriceEstimationRequest {
  package_type: 'document' | 'package';
  weight: number;
  pickup_city: string;
  pickup_state: string;
  delivery_city: string;
  delivery_state: string;
  service_type: 'standard' | 'express';
  quantity?: number;
  length?: number;
  width?: number;
  height?: number;
}

export interface PriceEstimationResult {
  total_price: number;
  quantity: number;
  weight_per_item: number;
  total_weight: number;
}

export interface LocationListResponse {
  city: string;
  state: string;
}
