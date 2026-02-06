/**
 * Shipments Screen
 * View all shipments
 */

import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { ShipmentCard } from "@/components/ui/ShipmentCard";
import { Colors, Spacing, FontSizes } from "@/constants/theme";

export default function ShipmentsScreen() {
  // TODO: Fetch actual shipments from API
  const shipments = [
    {
      id: "1",
      trackingNumber: "D2D-7829-XKP",
      location: "Lazimpat, Kathmandu",
      status: "In Transit" as const,
    },
    {
      id: "2",
      trackingNumber: "D2D-5431-MNO",
      location: "Thamel, Kathmandu",
      status: "Delivered" as const,
    },
    {
      id: "3",
      trackingNumber: "D2D-2198-ABC",
      location: "Patan, Lalitpur",
      status: "Processing" as const,
    },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: Colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.title, { color: Colors.text }]}>All Shipments</Text>

      {shipments.map((shipment) => (
        <ShipmentCard
          key={shipment.id}
          trackingNumber={shipment.trackingNumber}
          location={shipment.location}
          status={shipment.status}
          onPress={() => console.log(`View ${shipment.trackingNumber}`)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
  },
  title: {
    fontSize: FontSizes.xxl,
    fontWeight: "bold",
    marginBottom: Spacing.lg,
  },
});
