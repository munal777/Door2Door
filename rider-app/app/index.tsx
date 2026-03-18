/**
 * Home Dashboard Screen for Rider App
 * Shows rider status, active orders, and quick actions
 */

import React, { useState, useEffect } from "react";
import {
  Text,
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { riderService } from "@/services/rider.service";
import { Button } from "@/components/ui/Button";
import { Colors, Spacing, BorderRadius, FontSizes } from "@/constants/theme";
import { RiderProfile } from "@/types/api";

export default function HomeScreen() {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await riderService.getProfile();
      if (response.IsSuccess && response.Result) {
        setProfile(response.Result);
      }
    } catch (error) {
      console.error("Failed to load profile:", error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadProfile();
  };

  const handleAvailabilityChange = async (
    status: "available" | "busy" | "offline",
  ) => {
    try {
      const response = await riderService.updateAvailability({ status });
      if (response.IsSuccess) {
        Alert.alert("Success", `Status updated to ${status}`);
        loadProfile();
      } else {
        Alert.alert("Error", "Failed to update status");
      }
    } catch (error) {
      Alert.alert("Error", "An unexpected error occurred");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
      case "available":
        return Colors.success;
      case "busy":
        return Colors.warning;
      case "under_review":
        return Colors.info;
      case "suspended":
      case "offline":
        return Colors.error;
      default:
        return Colors.textSecondary;
    }
  };

  const getStatusText = (status: string) => {
    return status
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back! 👋</Text>
          {user && (
            <Text style={styles.userName}>
              {user.first_name} {user.last_name}
            </Text>
          )}
        </View>
        <Button variant="outline" size="sm" onPress={logout}>
          Logout
        </Button>
      </View>

      {/* Status Card */}
      {profile && (
        <View style={styles.statusCard}>
          <Text style={styles.statusCardTitle}>Account Status</Text>

          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Operational Status:</Text>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: getStatusColor(profile.operational_status) },
              ]}
            >
              <Text style={styles.statusBadgeText}>
                {getStatusText(profile.operational_status)}
              </Text>
            </View>
          </View>

          {profile.operational_status === "under_review" && (
            <View style={styles.infoBox}>
              <Text style={styles.infoText}>
                ⏳ Your account is under review. You'll be notified once
                approved.
              </Text>
            </View>
          )}

          {profile.operational_status === "active" && (
            <>
              <View style={styles.statusRow}>
                <Text style={styles.statusLabel}>Availability:</Text>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: getStatusColor(
                        profile.availability_status,
                      ),
                    },
                  ]}
                >
                  <Text style={styles.statusBadgeText}>
                    {getStatusText(profile.availability_status)}
                  </Text>
                </View>
              </View>

              {/* Availability Controls */}
              <View style={styles.availabilityControls}>
                <Text style={styles.controlLabel}>Update Availability:</Text>
                <View style={styles.buttonGroup}>
                  <Button
                    size="sm"
                    variant={
                      profile.availability_status === "available"
                        ? "primary"
                        : "outline"
                    }
                    onPress={() => handleAvailabilityChange("available")}
                    style={styles.smallButton}
                  >
                    Available
                  </Button>
                  <Button
                    size="sm"
                    variant={
                      profile.availability_status === "busy"
                        ? "primary"
                        : "outline"
                    }
                    onPress={() => handleAvailabilityChange("busy")}
                    style={styles.smallButton}
                  >
                    Busy
                  </Button>
                  <Button
                    size="sm"
                    variant={
                      profile.availability_status === "offline"
                        ? "primary"
                        : "outline"
                    }
                    onPress={() => handleAvailabilityChange("offline")}
                    style={styles.smallButton}
                  >
                    Offline
                  </Button>
                </View>
              </View>
            </>
          )}
        </View>
      )}

      {/* Vehicle Information */}
      {profile && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Vehicle Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Type:</Text>
            <Text style={styles.infoValue}>
              {getStatusText(profile.vehicle_type)}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Number:</Text>
            <Text style={styles.infoValue}>{profile.vehicle_number}</Text>
          </View>
          {profile.vehicle_model && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Model:</Text>
              <Text style={styles.infoValue}>{profile.vehicle_model}</Text>
            </View>
          )}
          {profile.vehicle_color && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Color:</Text>
              <Text style={styles.infoValue}>{profile.vehicle_color}</Text>
            </View>
          )}
        </View>
      )}

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => router.push("/(tabs)/profile" as any)}
        >
          <Text style={styles.actionButtonText}>View Profile</Text>
        </TouchableOpacity>

        {profile?.operational_status === "active" && (
          <>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() =>
                Alert.alert("Coming Soon", "Orders feature coming soon!")
              }
            >
              <Text style={styles.actionButtonText}>View Orders</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() =>
                Alert.alert("Coming Soon", "Earnings feature coming soon!")
              }
            >
              <Text style={styles.actionButtonText}>View Earnings</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.background,
  },
  loadingText: {
    fontSize: FontSizes.md,
    color: Colors.textSecondary,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  greeting: {
    fontSize: FontSizes.md,
    color: Colors.textSecondary,
  },
  userName: {
    fontSize: FontSizes.xl,
    fontWeight: "bold",
    color: Colors.text,
    marginTop: Spacing.xs,
  },
  statusCard: {
    margin: Spacing.lg,
    padding: Spacing.lg,
    backgroundColor: "white",
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusCardTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "600",
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  statusLabel: {
    fontSize: FontSizes.sm,
    color: Colors.textSecondary,
  },
  statusBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  statusBadgeText: {
    color: "white",
    fontSize: FontSizes.sm,
    fontWeight: "600",
  },
  infoBox: {
    backgroundColor: Colors.info + "20",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
  },
  infoText: {
    fontSize: FontSizes.sm,
    color: Colors.info,
  },
  availabilityControls: {
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  controlLabel: {
    fontSize: FontSizes.sm,
    fontWeight: "500",
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  buttonGroup: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  smallButton: {
    flex: 1,
  },
  card: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
    backgroundColor: "white",
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "600",
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: Spacing.sm,
  },
  infoLabel: {
    fontSize: FontSizes.sm,
    color: Colors.textSecondary,
  },
  infoValue: {
    fontSize: FontSizes.sm,
    fontWeight: "500",
    color: Colors.text,
  },
  quickActions: {
    margin: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "600",
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  actionButton: {
    backgroundColor: "white",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.sm,
  },
  actionButtonText: {
    fontSize: FontSizes.md,
    color: Colors.primary,
    fontWeight: "500",
  },
});
