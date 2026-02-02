import api from './api';
import { API_ENDPOINTS } from '@/constants/apiEndpoints';

export interface CourierDocument {
  document_type: 'company_registration' | 'company_pan_vat' | 'company_additional';
  document_number: string;
  uploaded_file: File;
}

export interface CourierRegistrationData {
  name: string;
  company_email: string;
  company_phone: string;
  address_line: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  documents: CourierDocument[];
}

export interface CourierRegistrationResponse {
  StatusCode: number;
  IsSuccess: boolean;
  ErrorMessage: any;
  Result?: {
    message: string;
  } | null;
}

export const courierService = {
  /**
   * Register a new courier provider
   */
  registerCourier: async (
    data: CourierRegistrationData
  ): Promise<CourierRegistrationResponse> => {
    const formData = new FormData();

    // Append basic fields
    formData.append('name', data.name);
    formData.append('company_email', data.company_email);
    formData.append('company_phone', data.company_phone);
    formData.append('address_line', data.address_line);
    formData.append('city', data.city);
    formData.append('state', data.state);
    formData.append('postal_code', data.postal_code);
    formData.append('country', data.country);

    // Append documents in nested format
    data.documents.forEach((doc, index) => {
      formData.append(`documents[${index}][document_type]`, doc.document_type);
      formData.append(`documents[${index}][document_number]`, doc.document_number);
      formData.append(`documents[${index}][uploaded_file]`, doc.uploaded_file);
    });

    const response = await api.post<CourierRegistrationResponse>(
      API_ENDPOINTS.ACCOUNTS.PROVIDER.REGISTER,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },
};

export default courierService;
