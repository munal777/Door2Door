/**
 * TrackingInput Component
 * Input field for tracking shipments
 */

import React, { useState } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { ScanBarcode, ArrowRight } from "lucide-react-native";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";

interface TrackingInputProps {
  onSubmit: (trackingCode: string) => void;
  onScan?: () => void;
}

export const TrackingInput: React.FC<TrackingInputProps> = ({
  onSubmit,
  onScan,
}) => {
  const [trackingCode, setTrackingCode] = useState("");

  const handleSubmit = () => {
    if (trackingCode.trim()) {
      onSubmit(trackingCode.trim());
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.scanButton, { backgroundColor: Colors.primary }]}
        onPress={onScan}
        activeOpacity={0.8}
      >
        <ScanBarcode size={24} color="#FFFFFF" strokeWidth={2.5} />
      </TouchableOpacity>

      <TextInput
        style={[
          styles.input,
          { backgroundColor: "#FFFFFF", color: Colors.text },
        ]}
        placeholder="Enter Tracking code"
        placeholderTextColor={Colors.mutedForeground}
        value={trackingCode}
        onChangeText={setTrackingCode}
        onSubmitEditing={handleSubmit}
        returnKeyType="search"
        autoCapitalize="characters"
      />

      <TouchableOpacity
        style={[styles.submitButton, { backgroundColor: Colors.primary }]}
        onPress={handleSubmit}
        activeOpacity={0.8}
      >
        <ArrowRight size={24} color="#FFFFFF" strokeWidth={2.5} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  scanButton: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  input: {
    flex: 1,
    height: 56,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    fontSize: FontSizes.md,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  submitButton: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
});
