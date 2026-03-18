import { Platform } from 'react-native';
import Constants from 'expo-constants';

const PHYSICAL_DEVICE_IP = '192.168.18.12'; // Update this if your IP changes

const LOCAL_API_URL = 'http://localhost:8000/api'; 
const ANDROID_EMULATOR_URL = 'http://10.0.2.2:8000/api';
const PHYSICAL_DEVICE_URL = `http://${PHYSICAL_DEVICE_IP}:8000/api`; 

// Automatically select the correct base URL
const getBaseUrl = () => {
    // Constants.executionEnvironment === 'storeClient' is the reliable check for Expo Go (SDK 50+)
    // Constants.appOwnership === 'expo' is the legacy fallback (SDK < 50)
    const isRunningInExpoGo =
        Constants.executionEnvironment === 'storeClient' ||
        Constants.appOwnership === 'expo';

    if (isRunningInExpoGo) {
        // Physical device using Expo Go - use computer's local IP
        return PHYSICAL_DEVICE_URL;
    }
    
    // Emulator/Simulator
    return Platform.OS === 'android' ? ANDROID_EMULATOR_URL : LOCAL_API_URL;
};

export const API_CONFIG = {
  BASE_URL: getBaseUrl(),
  TIMEOUT: 30000,
  ENDPOINTS: {
    // Auth endpoints
    LOGIN: '/accounts/auth/login/',
    REGISTER: '/accounts/auth/register/',
    SEND_OTP: '/accounts/auth/send-otp/',
    VALIDATE_OTP: '/accounts/auth/validate-otp/',
    CHANGE_PASSWORD: '/accounts/auth/change-password/',
    
    // Pricing endpoints
    ESTIMATE_PRICE: '/pricings/estimate/',
    LOCATIONS: '/pricings/locations/',

    // Order request endpoints
    ORDER_REQUEST_CREATE: '/orders/requests/',
    ORDER_REQUEST_LIST: '/orders/requests/list/',

    // Saved addresses endpoints
    SAVED_ADDRESSES: '/accounts/consumer/addresses/',

    // Public tracking endpoint
    ORDER_PUBLIC_TRACK: '/orders/track/',
  },
};
