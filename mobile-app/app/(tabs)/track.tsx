/**
 * Track Screen
 * Track shipment by code
 */

import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Alert } from "react-native";
import { TrackingInput } from "@/components/ui/TrackingInput";
import { Colors, Spacing, FontSizes } from "@/constants/theme";

export default function TrackScreen() {
  const [trackingResult, setTrackingResult] = useState<string | null>(null);

  const handleTrackingSubmit = (trackingCode: string) => {
    // TODO: Fetch actual tracking data from API
    setTrackingResult(trackingCode);
    Alert.alert("Tracking", `Searching for: ${trackingCode}`);
  };

  const handleScanCode = () => {
    Alert.alert("Scan Code", "Camera scanner would open here");
    // TODO: Implement barcode scanner
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: Colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.title, { color: Colors.text }]}>Track Shipment</Text>
      <Text style={[styles.subtitle, { color: Colors.mutedForeground }]}>
        Enter your tracking number to see shipment details
      </Text>

      <View style={styles.inputSection}>
        <TrackingInput
          onSubmit={handleTrackingSubmit}
          onScan={handleScanCode}
        />
      </View>

      {trackingResult && (
        <View style={[styles.resultCard, { backgroundColor: Colors.card }]}>
          <Text style={[styles.resultTitle, { color: Colors.text }]}>
            Tracking: {trackingResult}
          </Text>
          <Text style={[styles.resultText, { color: Colors.mutedForeground }]}>
            Tracking details will appear here
          </Text>
        </View>
      )}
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
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: FontSizes.md,
    marginBottom: Spacing.xl,
  },
  inputSection: {
    marginBottom: Spacing.xl,
  },
  resultCard: {
    padding: Spacing.lg,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  resultTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "600",
    marginBottom: Spacing.sm,
  },
  resultText: {
    fontSize: FontSizes.md,
  },
});
