import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { LocateFixed, MapPinned, X } from "lucide-react-native";
import { Input } from "@/components/ui/Input";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";

interface CoordinatePinCardProps {
  expanded: boolean;
  latitude: string;
  longitude: string;
  onToggle: () => void;
  onClear: () => void;
  onChangeLatitude: (value: string) => void;
  onChangeLongitude: (value: string) => void;
  error?: string;
}

export function CoordinatePinCard({
  expanded,
  latitude,
  longitude,
  onToggle,
  onClear,
  onChangeLatitude,
  onChangeLongitude,
  error,
}: CoordinatePinCardProps) {
  const hasCoordinates = Boolean(latitude.trim() && longitude.trim());

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.trigger,
          {
            backgroundColor: expanded ? Colors.secondary : Colors.card,
            borderColor: error ? Colors.destructive : Colors.border,
          },
        ]}
        onPress={onToggle}
        activeOpacity={0.8}
      >
        <View style={styles.triggerLeft}>
          <View
            style={[
              styles.iconWrap,
              { backgroundColor: expanded ? Colors.primary : Colors.secondary },
            ]}
          >
            {hasCoordinates ? (
              <MapPinned
                size={18}
                color={expanded ? Colors.primaryForeground : Colors.primary}
                strokeWidth={2}
              />
            ) : (
              <LocateFixed
                size={18}
                color={expanded ? Colors.primaryForeground : Colors.primary}
                strokeWidth={2}
              />
            )}
          </View>
          <View style={styles.triggerCopy}>
            <Text style={[styles.title, { color: Colors.text }]}>
              Pin Pickup Location
            </Text>
            <Text style={[styles.subtitle, { color: Colors.mutedForeground }]}>
              {hasCoordinates
                ? "Coordinates saved for later map integration"
                : "Add latitude and longitude manually for now"}
            </Text>
          </View>
        </View>
        {hasCoordinates ? (
          <TouchableOpacity onPress={onClear} hitSlop={8}>
            <X size={18} color={Colors.mutedForeground} strokeWidth={2} />
          </TouchableOpacity>
        ) : null}
      </TouchableOpacity>

      {expanded ? (
        <View
          style={[
            styles.panel,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <Text style={[styles.helperText, { color: Colors.mutedForeground }]}>
            Map pinning will be connected later. Until then, you can store the
            pickup coordinates here.
          </Text>
          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <Input
                label="Latitude"
                placeholder="27.717245"
                value={latitude}
                onChangeText={onChangeLatitude}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.halfWidth}>
              <Input
                label="Longitude"
                placeholder="85.323959"
                value={longitude}
                onChangeText={onChangeLongitude}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  trigger: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  triggerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    flex: 1,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  triggerCopy: {
    flex: 1,
  },
  title: {
    fontSize: FontSizes.md,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  panel: {
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
  },
  helperText: {
    fontSize: FontSizes.sm,
    marginBottom: Spacing.md,
    lineHeight: 20,
  },
  row: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  halfWidth: {
    flex: 1,
  },
  errorText: {
    color: Colors.destructive,
    fontSize: FontSizes.sm,
    marginTop: Spacing.xs,
  },
});
