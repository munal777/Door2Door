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
    RIDERS: {
      LIST: '/accounts/admin/riders/',
      DETAIL: (id: number) => `/accounts/admin/riders/${id}/`,
      APPROVE: (id: number) => `/accounts/admin/riders/${id}/approve/`,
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

  // Orders endpoints
  ORDERS: {
    MANUAL: {
      CREATE: '/orders/manual/',
      LIST: '/orders/manual/list/',
      DETAIL: (orderNumber: string) => `/orders/manual/${orderNumber}/`,
    },
    PAYMENT: (orderNumber: string) => `/orders/${orderNumber}/payment/`,
    STATS: '/orders/stats/',
    BUCKETS: {
      CREATE: '/orders/buckets/',
      LIST: '/orders/buckets/list/',
      DETAIL: (bucketNumber: string) => `/orders/buckets/${bucketNumber}/`,
      ADD_ORDERS: (bucketNumber: string) => `/orders/buckets/${bucketNumber}/add-orders/`,
      UPDATE_LOCATION: (bucketNumber: string) => `/orders/buckets/${bucketNumber}/update-location/`,
      CLOSE: (bucketNumber: string) => `/orders/buckets/${bucketNumber}/close/`,
    },
    TRACKING: {
      PUBLIC: (orderNumber: string) => `/orders/track/${orderNumber}/`,
    },
  },

  // Invitations endpoints
  INVITATIONS: {
    SEND: '/accounts/invitations/send/',
    LIST: '/accounts/invitations/',
    DETAIL: (id: number) => `/accounts/invitations/${id}/`,
    REVOKE: (id: number) => `/accounts/invitations/${id}/revoke/`,
  },
} as const;
