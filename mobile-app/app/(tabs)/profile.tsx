/**
 * Profile Screen
 * User profile and settings
 */

import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { User, Phone, Mail, LogOut, ChevronRight } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await logout();
          // Navigation will be handled automatically by _layout.tsx
        },
      },
    ]);
  };

  const InfoRow = ({
    icon: Icon,
    label,
    value,
  }: {
    icon: any;
    label: string;
    value: string;
  }) => (
    <View style={[styles.infoRow, { borderBottomColor: Colors.border }]}>
      <View style={styles.infoLeft}>
        <View
          style={[styles.iconContainer, { backgroundColor: Colors.secondary }]}
        >
          <Icon size={20} color={Colors.primary} strokeWidth={2} />
        </View>
        <View style={styles.infoContent}>
          <Text style={[styles.infoLabel, { color: Colors.mutedForeground }]}>
            {label}
          </Text>
          <Text style={[styles.infoValue, { color: Colors.text }]}>
            {value}
          </Text>
        </View>
      </View>
    </View>
  );

  const MenuItem = ({
    title,
    description,
    onPress,
  }: {
    title: string;
    description?: string;
    onPress: () => void;
  }) => (
    <TouchableOpacity
      style={[styles.menuItem, { borderBottomColor: Colors.border }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.menuCopy}>
        <Text style={[styles.menuText, { color: Colors.text }]}>{title}</Text>
        {description ? (
          <Text
            style={[styles.menuDescription, { color: Colors.mutedForeground }]}
          >
            {description}
          </Text>
        ) : null}
      </View>
      <ChevronRight size={20} color={Colors.mutedForeground} />
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: Colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Profile Header */}
      <View style={[styles.profileHeader, { backgroundColor: Colors.card }]}>
        <View style={[styles.avatar, { backgroundColor: Colors.primary }]}>
          <Text style={styles.avatarText}>
            {user?.first_name[0]}
            {user?.last_name[0]}
          </Text>
        </View>
        <Text style={[styles.name, { color: Colors.text }]}>
          {user?.first_name} {user?.last_name}
        </Text>
        <Text style={[styles.userType, { color: Colors.mutedForeground }]}>
          {user?.user_type
            ?.replace("_", " ")
            .replace(/\b\w/g, (c) => c.toUpperCase())}
        </Text>
      </View>

      {/* Account Information */}
      <View style={[styles.section, { backgroundColor: Colors.card }]}>
        <Text style={[styles.sectionTitle, { color: Colors.text }]}>
          Account Information
        </Text>
        <InfoRow
          icon={User}
          label="Full Name"
          value={`${user?.first_name} ${user?.last_name}`}
        />
        <InfoRow icon={Mail} label="Email" value={user?.email || ""} />
        <InfoRow
          icon={Phone}
          label="Phone"
          value={user?.phone_number || "Not provided"}
        />
      </View>

      {/* Settings Menu */}
      <View style={[styles.section, { backgroundColor: Colors.card }]}>
        <Text style={[styles.sectionTitle, { color: Colors.text }]}>
          Settings
        </Text>
        <MenuItem
          title="Saved Addresses"
          description="Manage your frequent pickup locations"
          onPress={() => router.push("/settings/addresses")}
        />
        <MenuItem
          title="Edit Profile"
          onPress={() => console.log("Edit profile")}
        />
        <MenuItem
          title="Notifications"
          onPress={() => console.log("Notifications")}
        />
        <MenuItem
          title="Privacy & Security"
          onPress={() => console.log("Privacy")}
        />
        <MenuItem title="Help & Support" onPress={() => console.log("Help")} />
      </View>

      {/* Logout Button */}
      <View style={styles.logoutSection}>
        <Button title="Logout" variant="outline" onPress={handleLogout} fullWidth />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: Spacing.xxl,
  },
  profileHeader: {
    alignItems: "center",
    paddingVertical: Spacing.xxl,
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  avatarText: {
    fontSize: FontSizes.xxl,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  name: {
    fontSize: FontSizes.xl,
    fontWeight: "bold",
    marginBottom: 4,
  },
  userType: {
    fontSize: FontSizes.md,
  },
  section: {
    marginBottom: Spacing.md,
    paddingVertical: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "600",
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
  },
  infoLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: FontSizes.sm,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: FontSizes.md,
    fontWeight: "500",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
  },
  menuText: {
    fontSize: FontSizes.md,
    fontWeight: "500",
  },
  menuCopy: {
    flex: 1,
    paddingRight: Spacing.md,
  },
  menuDescription: {
    fontSize: FontSizes.sm,
    marginTop: 4,
    lineHeight: 18,
  },
  logoutSection: {
    paddingHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
  },
});
