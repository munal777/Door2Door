/**
 * Reusable Button Component
 */

import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableOpacityProps,
} from 'react-native';
import { Colors, BorderRadius, FontSizes, Spacing } from '@/constants/theme';

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  fullWidth?: boolean;
}

export const Button = ({
  title,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  fullWidth = false,
  disabled,
  style,
  ...props
}: ButtonProps) => {
  const getBackgroundColor = () => {
    if (disabled || isLoading) return Colors.muted;
    switch (variant) {
      case 'primary':      return Colors.primary;
      case 'secondary':    return Colors.secondary;
      case 'destructive':  return Colors.errorBg;
      case 'outline':
      case 'ghost':        return 'transparent';
      default:             return Colors.primary;
    }
  };

  const getTextColor = () => {
    if (disabled || isLoading) return Colors.mutedForeground;
    switch (variant) {
      case 'primary':      return Colors.primaryForeground;
      case 'secondary':    return Colors.secondaryForeground;
      case 'destructive':  return Colors.error;
      case 'outline':      return Colors.primary;
      case 'ghost':        return Colors.text;
      default:             return Colors.primaryForeground;
    }
  };

  const getBorderColor = () => {
    if (variant === 'outline') return Colors.primary;
    if (variant === 'destructive') return Colors.error;
    return 'transparent';
  };

  const getPadding = () => {
    switch (size) {
      case 'sm': return { paddingVertical: Spacing.xs + 2, paddingHorizontal: Spacing.md };
      case 'lg': return { paddingVertical: Spacing.md + 2, paddingHorizontal: Spacing.xl };
      default:   return { paddingVertical: Spacing.md - 2, paddingHorizontal: Spacing.lg };
    }
  };

  const getFontSize = () => {
    switch (size) {
      case 'sm': return FontSizes.sm;
      case 'lg': return FontSizes.lg;
      default:   return FontSizes.md;
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.button,
        {
          backgroundColor: getBackgroundColor(),
          borderColor: getBorderColor(),
          borderWidth: variant === 'outline' || variant === 'destructive' ? 1.5 : 0,
          width: fullWidth ? '100%' : 'auto',
          ...getPadding(),
        },
        style,
      ]}
      disabled={disabled || isLoading}
      activeOpacity={0.8}
      {...props}
    >
      {isLoading ? (
        <ActivityIndicator color={getTextColor()} size="small" />
      ) : (
        <Text style={[styles.text, { color: getTextColor(), fontSize: getFontSize() }]}>
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  text: {
    fontWeight: '600',
    letterSpacing: 0.1,
  },
});
