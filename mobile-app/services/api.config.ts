import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';

const PHYSICAL_DEVICE_IP = '192.168.18.11'; // Fallback when auto-detection is unavailable

const LOCAL_API_URL = 'http://localhost:8000/api'; 
const ANDROID_EMULATOR_URL = 'http://10.0.2.2:8000/api';
const PHYSICAL_DEVICE_URL = `http://${PHYSICAL_DEVICE_IP}:8000/api`; 

const ENV_API_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

const resolveExpoHostApiUrl = () => {
  const hostUri =
    (Constants.expoConfig as any)?.hostUri ||
    (Constants as any)?.manifest2?.extra?.expoClient?.hostUri;

  if (!hostUri || typeof hostUri !== 'string') {
    return null;
  }

  const host = hostUri.split(':')[0];
  if (!host) {
    return null;
  }

  return `http://${host}:8000/api`;
};

const getBaseUrl = () => {
  if (ENV_API_URL && ENV_API_URL.trim()) {
    return ENV_API_URL.trim();
  }

  const expoHostApiUrl = resolveExpoHostApiUrl();
  if (expoHostApiUrl) {
    return expoHostApiUrl;
  }

  const isPhysicalDevice = Device.isDevice;

    if (isPhysicalDevice) {
        // Real phone (Expo Go OR Dev Client)
        return PHYSICAL_DEVICE_URL;
    }

    // Emulator
    return Platform.OS === 'android' 
        ? ANDROID_EMULATOR_URL 
        : LOCAL_API_URL;
};

export const API_CONFIG = {
  BASE_URL: getBaseUrl(),
  TIMEOUT: 30000,
  ENDPOINTS: {
    // Auth endpoints
    LOGIN: '/accounts/auth/login/consumer/',
    REGISTER: '/accounts/auth/register/',
    SEND_OTP: '/accounts/auth/send-otp/',
    VALIDATE_OTP: '/accounts/auth/validate-otp/',
    CHANGE_PASSWORD: '/accounts/auth/change-password/',
    REGISTER_PUSH_TOKEN: '/notifications/push-token/',
    UNREGISTER_PUSH_TOKEN: '/notifications/push-token/unregister/',
    
    // Pricing endpoints
    ESTIMATE_PRICE: '/pricings/estimate/',
    LOCATIONS: '/pricings/locations/',

    // Order request endpoints
    ORDER_REQUEST_CREATE: '/orders/requests/',
    ORDER_REQUEST_LIST: '/orders/requests/list/',

    // Payments endpoints
    ESEWA_PAYMENT_INIT: '/payments/esewa/init/',

    // Saved addresses endpoints
    SAVED_ADDRESSES: '/accounts/consumer/addresses/',

    // Public tracking endpoint
    ORDER_PUBLIC_TRACK: '/orders/track/',
  },
};
