/**
 * ShipmentCard Component
 * Displays shipment information
 */

import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Package } from "lucide-react-native";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";

interface ShipmentCardProps {
  trackingNumber: string;
  location: string;
  status: "In Transit" | "Delivered" | "Pending" | "Processing";
  onPress?: () => void;
}

export const ShipmentCard: React.FC<ShipmentCardProps> = ({
  trackingNumber,
  location,
  status,
  onPress,
}) => {
  const getStatusColor = () => {
    switch (status) {
      case "Delivered":
        return "#10B981"; // green
      case "In Transit":
        return "#3B82F6"; // blue
      case "Processing":
        return "#F59E0B"; // amber
      case "Pending":
        return "#6B7280"; // gray
      default:
        return Colors.mutedForeground;
    }
  };

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: Colors.card }]}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={!onPress}
    >
      <View
        style={[styles.iconContainer, { backgroundColor: Colors.secondary }]}
      >
        <Package size={24} color={Colors.primary} strokeWidth={2} />
      </View>

      <View style={styles.content}>
        <Text style={[styles.trackingNumber, { color: Colors.text }]}>
          {trackingNumber}
        </Text>
        <Text style={[styles.location, { color: Colors.mutedForeground }]}>
          {location}
        </Text>
      </View>

      <View
        style={[
          styles.statusBadge,
          { backgroundColor: getStatusColor() + "20" },
        ]}
      >
        <Text style={[styles.statusText, { color: getStatusColor() }]}>
          {status}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  content: {
    flex: 1,
  },
  trackingNumber: {
    fontSize: FontSizes.md,
    fontWeight: "600",
    marginBottom: 4,
  },
  location: {
    fontSize: FontSizes.sm,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
  },
  statusText: {
    fontSize: FontSizes.sm,
    fontWeight: "600",
  },
});
