/**
 * Reusable Button Component
 */

import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableOpacityProps,
} from "react-native";
import { Colors, BorderRadius, FontSizes, Spacing } from "@/constants/theme";

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  fullWidth?: boolean;
}

export const Button = ({
  title,
  variant = "primary",
  size = "md",
  isLoading = false,
  fullWidth = false,
  disabled,
  style,
  ...props
}: ButtonProps) => {
  const getBackgroundColor = () => {
    if (disabled || isLoading) return Colors.muted;
    switch (variant) {
      case "primary":
        return Colors.primary;
      case "secondary":
        return Colors.secondary;
      case "destructive":
        return Colors.errorBg;
      case "outline":
      case "ghost":
        return "transparent";
      default:
        return Colors.primary;
    }
  };

  const getTextColor = () => {
    if (disabled || isLoading) return Colors.mutedForeground;
    switch (variant) {
      case "primary":
        return Colors.primaryForeground;
      case "secondary":
        return Colors.secondaryForeground;
      case "destructive":
        return Colors.error;
      case "outline":
        return Colors.primary;
      case "ghost":
        return Colors.primary;
      default:
        return Colors.primaryForeground;
    }
  };

  const getBorderColor = () => {
    if (variant === "outline") return Colors.border;
    return "transparent";
  };

  const getPadding = () => {
    switch (size) {
      case "sm":
        return {
          minHeight: 36,
          paddingVertical: Spacing.sm,
          paddingHorizontal: Spacing.md - 2,
        };
      case "lg":
        return {
          minHeight: 44,
          paddingVertical: Spacing.sm + 2,
          paddingHorizontal: Spacing.lg - 2,
        };
      default:
        return {
          minHeight: 40,
          paddingVertical: Spacing.sm + 1,
          paddingHorizontal: Spacing.md,
        };
    }
  };

  const getFontSize = () => {
    switch (size) {
      case "sm":
        return FontSizes.sm;
      case "lg":
        return FontSizes.md;
      default:
        return FontSizes.sm;
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.button,
        {
          backgroundColor: getBackgroundColor(),
          borderColor: getBorderColor(),
          borderWidth: variant === "outline" ? 1 : 0,
          width: fullWidth ? "100%" : "auto",
          ...getPadding(),
        },
        style,
      ]}
      disabled={disabled || isLoading}
      activeOpacity={0.86}
      {...props}
    >
      {isLoading ? (
        <ActivityIndicator color={getTextColor()} size="small" />
      ) : (
        <Text
          style={[
            styles.text,
            { color: getTextColor(), fontSize: getFontSize() },
          ]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  text: {
    fontWeight: "600",
    letterSpacing: 0.15,
  },
});
