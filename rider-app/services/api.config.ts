import { Platform } from 'react-native';
import Constants from 'expo-constants';

// **IMPORTANT**: When using Expo Go on a physical device, update PHYSICAL_DEVICE_IP
// with your computer's local IP address. Find it by running: ipconfig (Windows) or ifconfig (Mac/Linux)
const PHYSICAL_DEVICE_IP = '192.168.18.12'; // Update this if your IP changes

const LOCAL_API_URL = 'http://localhost:8000/api'; // For iOS Simulator / Web
const ANDROID_EMULATOR_URL = 'http://10.0.2.2:8000/api'; // For Android Emulator
const PHYSICAL_DEVICE_URL = `http://${PHYSICAL_DEVICE_IP}:8000/api`; // For physical devices with Expo Go

// Automatically select the correct base URL
const getBaseUrl = () => {
    // Check if running on a physical device (Expo Go)
    const isRunningInExpoGo = Constants.appOwnership === 'expo';
    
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
  GOOGLE_MAPS_API_KEY:
    (Constants.expoConfig?.extra as { googleMapsApiKey?: string } | undefined)
      ?.googleMapsApiKey || 
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ||
    "",
  ENDPOINTS: {
    // Auth endpoints
    LOGIN: '/accounts/auth/login/',
    CHANGE_PASSWORD: '/accounts/auth/change-password/',
    SEND_OTP: '/accounts/auth/send-otp/',
    VALIDATE_OTP: '/accounts/auth/validate-otp/',
    
    // Rider endpoints
    RIDER_REGISTER: '/accounts/riders/register/',
    RIDER_PROFILE: '/accounts/riders/profile/',
    RIDER_AVAILABILITY: '/accounts/riders/availability/',
    RIDER_ASSIGNED_ORDERS: '/riders/app/orders/',
    RIDER_ASSIGNED_ORDER_DETAIL: (orderNumber: string) =>
      `/riders/app/orders/${orderNumber}/`,
    RIDER_ASSIGNED_ORDER_STATUS: (orderNumber: string) =>
      `/riders/app/orders/${orderNumber}/status/`,
    RIDER_ASSIGNED_ORDER_LOCATION_HTTP: (orderNumber: string) =>
      `/riders/app/orders/${orderNumber}/location/`,
  },
};
