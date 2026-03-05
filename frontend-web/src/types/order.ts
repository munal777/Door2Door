// Order Types
export interface Order {
  id: number;
  order_number: string;
  order_type: 'manual' | 'online';
  courier_provider: number;
  service_type: 'standard' | 'express';
  
  // Sender Information
  sender_name: string;
  sender_phone: string;
  sender_email?: string;
  sender_address: string;
  sender_city: string;
  sender_state: string;
  sender_latitude?: number;
  sender_longitude?: number;
  
  // Receiver Information
  receiver_name: string;
  receiver_phone: string;
  receiver_email?: string;
  receiver_address: string;
  receiver_city: string;
  receiver_state: string;
  receiver_latitude?: number;
  receiver_longitude?: number;
  
  // Package Information
  package_type: 'document' | 'package';
  weight: number;
  length?: number;
  width?: number;
  height?: number;
  package_description?: string;
  
  // Service & Pricing
  estimated_delivery_hours: number;
  total_price: number;
  
  // Status & Payment
  status: 'pending' | 'confirmed' | 'picked_up' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'cancelled' | 'returned';
  payment_status: 'pending' | 'paid' | 'refunded';
  payment_method: 'cod' | 'esewa';
  
  // Timestamps
  created_at: string;
  updated_at: string;
  confirmed_at?: string;
  picked_up_at?: string;
  delivered_at?: string;
  cancelled_at?: string;
  
  // Optional fields
  cancellation_reason?: string;
  
  // Staff Reference
  created_by?: {
    id: number;
    user: {
      name: string;
      email: string;
    };
  };
}

export interface CreateOrderData {
  service_type: 'standard' | 'express';
  
  // Sender Information
  sender_name: string;
  sender_phone: string;
  sender_email?: string;
  sender_address: string;
  sender_city: string;
  sender_state: string;
  
  // Receiver Information
  receiver_name: string;
  receiver_phone: string;
  receiver_email?: string;
  receiver_address: string;
  receiver_city: string;
  receiver_state: string;
  
  // Package Information
  package_type: 'document' | 'package';
  weight: number;
  length?: number;
  width?: number;
  height?: number;
  package_description?: string;
  
  // Payment
  payment_method: 'cod' | 'esewa';
  payment_status?: 'pending' | 'paid';
}

export interface OrderTracking {
  id: number;
  order: number;
  status: string;
  location_city: string;
  remarks: string;
  created_at: string;
  updated_by?: {
    id: number;
    user: {
      name: string;
    };
  };
}

export interface PublicOrderTracking {
  order_number: string;
  status: string;
  location_city: string;
  remarks: string;
  created_at: string;
}

export interface OrderStats {
  total_manual_orders: number;
  by_status: {
    pending: number;
    confirmed: number;
    picked_up: number;
    in_transit: number;
    out_for_delivery: number;
    delivered: number;
    cancelled: number;
    returned: number;
  };
  by_payment_status: {
    pending: number;
    paid: number;
    refunded: number;
  };
  by_service_type: {
    standard: number;
    express: number;
  };
}

export interface OrderFilters {
  status?: string;
  payment_status?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
}
