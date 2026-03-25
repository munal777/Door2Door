export interface EsewaInitPayload {
  amount: string;
  tax_amount: string;
  total_amount: string;
  transaction_uuid: string;
  product_code: string;
  product_service_charge: string;
  product_delivery_charge: string;
  success_url: string;
  failure_url: string;
  signed_field_names: string;
  signature: string;
}

export interface EsewaPaymentInitResult {
  esewa_payload: EsewaInitPayload;
  esewa_form_url: string;
}

export type EsewaPaymentStatus = "success" | "failed";

export interface EsewaPaymentCallbackParams {
  status: EsewaPaymentStatus;
  message: string;
  transaction_uuid?: string;
  order_number?: string;
}
