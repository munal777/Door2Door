// Transport Bucket Types

export interface TransportBucket {
  id: number;
  bucket_number: string;
  origin_city: string;
  destination_city: string;
  vehicle_number?: string;
  driver_name?: string;
  driver_phone?: string;
  courier_provider: number;
  created_by: {
    id: number;
    user: {
      name: string;
      email: string;
    };
  };
  created_at: string;
  closed_at?: string;
  
  // Summary Data
  total_orders?: number;
  orders?: BucketOrder[];
  tracking_history?: BucketTracking[];
  stops?: BucketStop[];
}

export interface BucketOrder {
  id: number;
  order_number: string;
  receiver_city: string;
  receiver_name: string;
  package_type: string;
  weight: string;
  added_at: string;
}

export interface BucketStop {
  id: number;
  city_name: string;
  stop_order: number;
  orders_count: number;
}

export interface BucketTracking {
  id: number;
  action: 'departed_origin' | 'arrived_transit' | 'departed_transit' | 'arrived_destination' | 'partial_unload';
  location_city: string;
  orders_updated_count: number;
  scanned_by: {
    id: number;
    user: {
      name: string;
      email: string;
    };
  };
  created_at: string;
  notes?: string;
  bucket_stop?: {
    id: number;
    city_name: string;
  };
}

export interface CreateBucketData {
  origin_city: string;
  stops: Array<{
    city_name: string;
    stop_order: number;
  }>;
}

export interface AddOrdersToBucketData {
  order_numbers: string[];
}

export interface UpdateBucketLocationData {
  action: 'departed_origin' | 'arrived_transit' | 'departed_transit' | 'arrived_destination' | 'partial_unload';
  location_city: string;
  bucket_stop_id?: number;
}

export interface BucketFilters {
  status?: 'open' | 'closed';
  origin_city?: string;
  destination_city?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
}

// Tracking event result
export interface TrackingEventResult {
  bucket_tracking_id: number;
  action: string;
  location_city: string;
  orders_updated: number;
  order_ids: number[];
  duplicate: boolean;
  timestamp: string;
}
