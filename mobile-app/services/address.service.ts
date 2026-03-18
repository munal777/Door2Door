import { ApiResponse } from "@/types/api";
import { SavedAddress, SavedAddressPayload } from "@/types/address";

import { apiClient } from "./api.client";
import { API_CONFIG } from "./api.config";

class AddressService {
  async list(): Promise<ApiResponse<SavedAddress[]>> {
    return apiClient.get<SavedAddress[]>(API_CONFIG.ENDPOINTS.SAVED_ADDRESSES);
  }

  async getById(addressId: number): Promise<ApiResponse<SavedAddress>> {
    return apiClient.get<SavedAddress>(
      `${API_CONFIG.ENDPOINTS.SAVED_ADDRESSES}${addressId}/`,
    );
  }

  async create(
    payload: SavedAddressPayload,
  ): Promise<ApiResponse<SavedAddress>> {
    return apiClient.post<SavedAddress>(
      API_CONFIG.ENDPOINTS.SAVED_ADDRESSES,
      payload,
    );
  }

  async update(
    addressId: number,
    payload: SavedAddressPayload,
  ): Promise<ApiResponse<SavedAddress>> {
    return apiClient.put<SavedAddress>(
      `${API_CONFIG.ENDPOINTS.SAVED_ADDRESSES}${addressId}/`,
      payload,
    );
  }

  async patch(
    addressId: number,
    payload: Partial<SavedAddressPayload>,
  ): Promise<ApiResponse<SavedAddress>> {
    return apiClient.patch<SavedAddress>(
      `${API_CONFIG.ENDPOINTS.SAVED_ADDRESSES}${addressId}/`,
      payload,
    );
  }

  async remove(
    addressId: number,
  ): Promise<ApiResponse<{ message: string }>> {
    return apiClient.delete<{ message: string }>(
      `${API_CONFIG.ENDPOINTS.SAVED_ADDRESSES}${addressId}/`,
    );
  }
}

export const addressService = new AddressService();
