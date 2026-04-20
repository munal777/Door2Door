export type OrderRequestPackageType = "document" | "package";
export type OrderRequestServiceType = "standard" | "express";
export type OrderRequestPaymentMethod = "cod" | "esewa" | "sender_prepaid";
export type OrderPaymentStatus = "pending" | "paid" | "failed" | "refunded";

export interface OrderRequestCreatePayload {
  pickup_name: string;
  pickup_phone: string;
  pickup_address: string;
  pickup_city: string;
  pickup_state: string;
  pickup_latitude: number;
  pickup_longitude: number;
  delivery_name: string;
  delivery_phone: string;
  delivery_address: string;
  delivery_city: string;
  delivery_state: string;
  package_type: OrderRequestPackageType;
  weight: number;
  service_type: OrderRequestServiceType;
  payment_method: OrderRequestPaymentMethod;
  estimated_price: number;
  package_description?: string;
  length?: number;
  width?: number;
  height?: number;
  delivery_latitude?: number;
  delivery_longitude?: number;
}


export interface OrderRequestCreateResult {
  message: string;
}

export interface OrderRequestListItem {
  id: number;
  request_number: string;
  status_display: string;
  pickup_city: string;
  delivery_city: string;
  package_type_display: string;
  service_type_display: string;
  estimated_price: number | string;
  order_number: string | null;
  payment_status: OrderPaymentStatus | null;
  payment_status_display: string | null;
  payment_method: OrderRequestPaymentMethod | null;
  payment_method_display: string | null;
  can_pay_with_esewa: boolean;
  created_at: string;
  expires_at: string;
  responded_at: string | null;
}