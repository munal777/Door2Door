// API Endpoints Constants

export const API_ENDPOINTS = {
  // Account endpoints
  ACCOUNTS: {
    PROVIDER: {
      REGISTER: '/accounts/provider/register/',
      CHECK_STATUS: '/accounts/provider/check-status/',
    },
    AUTH: {
      LOGIN: '/accounts/auth/login/',
      SEND_OTP: '/accounts/auth/send-otp/',
      VALIDATE_OTP: '/accounts/auth/validate-otp/',
      CHANGE_PASSWORD: '/accounts/auth/change-password/',
    },
  },

  // Admin endpoints
  ADMIN: {
    PROVIDERS: {
      LIST: '/accounts/provider/',
      DETAIL: (id: number) => `/accounts/provider/${id}/`,
      APPROVE: (id: number) => `/accounts/provider/${id}/approve/`,
    },
  },

  // Pricing endpoints
  PRICINGS: {
    WEIGHT_SLABS: {
      LIST: '/pricings/admin/weight-slabs/',
      DETAIL: (id: number) => `/pricings/admin/weight-slabs/${id}/`,
    },
    SERVICE_TYPES: {
      LIST: '/pricings/admin/service-types/',
      DETAIL: (id: number) => `/pricings/admin/service-types/${id}/`,
    },
    LOCATIONS: {
      LIST: '/pricings/admin/locations/',
      DETAIL: (id: number) => `/pricings/admin/locations/${id}/`,
    },
  },
} as const;
