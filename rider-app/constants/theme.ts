/**
 * Door2Door Rider App Theme
 * Colors aligned with web app's indigo/purple brand theme
 */

import { Platform } from 'react-native';

// Door2Door Brand Colors - Indigo/Purple Theme (matching web app)
export const Colors = {
  // Base colors
  text: '#252525', // foreground
  background: '#FFFFFF',
  
  // Primary brand color - Indigo-600
  primary: '#4F46E5',
  primaryForeground: '#FFFFFF',
  
  // Secondary
  secondary: '#F5F3FF', // Indigo-50
  secondaryForeground: '#374151',
  
  // Accent
  accent: '#F5F3FF',
  accentForeground: '#4F46E5',
  
  // Muted
  muted: '#F9FAFB',
  mutedForeground: '#9CA3AF',
  
  // Destructive
  destructive: '#EF4444',
  destructiveForeground: '#FFFFFF',
  error: '#EF4444', // Alias for destructive
  
  // Border and input
  border: '#E5E7EB',
  input: '#E5E7EB',
  ring: '#4F46E5',
  
  // Card
  card: '#FFFFFF',
  cardForeground: '#252525',
  
  // Tab bar
  tabIconDefault: '#9CA3AF',
  tabIconSelected: '#4F46E5',
  tint: '#4F46E5',
  icon: '#9CA3AF',
  
  // Success
  success: '#10B981',
  successForeground: '#FFFFFF',
  
  // Warning
  warning: '#F59E0B',
  warningForeground: '#FFFFFF',
  
  // Info
  info: '#3B82F6',
  infoForeground: '#FFFFFF',
  
  // Text colors
  textPrimary: '#252525',
  textSecondary: '#6B7280',
};

export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 10,
  lg: 12,
  xl: 16,
  full: 9999,
};

export const FontSizes = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  xxl: 24,
  xxxl: 32,
};

export const Fonts = Platform.select({
  ios: {
    sans: 'System',
    mono: 'Courier New',
  },
  android: {
    sans: 'Roboto',
    mono: 'monospace',
  },
  default: {
    sans: 'system-ui',
    mono: 'monospace',
  },
});
