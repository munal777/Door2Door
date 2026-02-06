/**
 * ActionCard Component
 * Reusable action card for the home screen
 */

import React from "react";
import {
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  ViewStyle,
} from "react-native";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";
import { LucideIcon } from "lucide-react-native";

interface ActionCardProps {
  icon: LucideIcon;
  title: string;
  onPress: () => void;
  style?: ViewStyle;
}

export const ActionCard: React.FC<ActionCardProps> = ({
  icon: Icon,
  title,
  onPress,
  style,
}) => {
  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: Colors.card }, style]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View
        style={[styles.iconContainer, { backgroundColor: Colors.secondary }]}
      >
        <Icon size={28} color={Colors.primary} strokeWidth={2} />
      </View>
      <Text style={[styles.title, { color: Colors.text }]} numberOfLines={2}>
        {title}
      </Text>
      <View style={styles.arrow}>
        <Text
          style={{ color: Colors.primary, fontSize: 20, fontWeight: "600" }}
        >
          →
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  title: {
    flex: 1,
    fontSize: FontSizes.lg,
    fontWeight: "600",
  },
  arrow: {
    marginLeft: Spacing.sm,
  },
});
