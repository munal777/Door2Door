import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { Bell } from "lucide-react-native";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";

export default function NotificationsScreen() {
  return (
    <ScrollView
      style={[styles.container, { backgroundColor: Colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.emptyCard,
          { backgroundColor: Colors.card, borderColor: Colors.border },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: Colors.secondary }]}>
          <Bell size={24} color={Colors.primary} strokeWidth={2} />
        </View>
        <Text style={[styles.title, { color: Colors.text }]}>
          No notifications yet
        </Text>
        <Text style={[styles.subtitle, { color: Colors.mutedForeground }]}>
          Updates about your requests, tracking progress, and delivery activity
          will appear here.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    alignItems: "center",
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: FontSizes.lg,
    fontWeight: "700",
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: FontSizes.sm,
    textAlign: "center",
    lineHeight: 20,
  },
});
