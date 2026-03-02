/**
 * Profile Screen
 * Displays and allows editing of rider profile
 */

import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  RefreshControl,
} from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { riderService } from "@/services/rider.service";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Colors, Spacing, BorderRadius, FontSizes } from "@/constants/theme";
import { RiderProfile } from "@/types/api";

export default function ProfileScreen() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Editable fields
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [vehicleColor, setVehicleColor] = useState("");

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await riderService.getProfile();
      if (response.IsSuccess && response.Result) {
        setProfile(response.Result);
        // Set editable fields
        setEmergencyContactName(response.Result.emergency_contact_name || "");
        setEmergencyContactPhone(response.Result.emergency_contact_phone || "");
        setVehicleModel(response.Result.vehicle_model || "");
        setVehicleColor(response.Result.vehicle_color || "");
      }
    } catch (error) {
      console.error("Failed to load profile:", error);
      Alert.alert("Error", "Failed to load profile");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadProfile();
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await riderService.updateProfile({
        emergency_contact_name: emergencyContactName,
        emergency_contact_phone: emergencyContactPhone,
        vehicle_model: vehicleModel,
        vehicle_color: vehicleColor,
      });

      if (response.IsSuccess) {
        Alert.alert("Success", "Profile updated successfully");
        setProfile(response.Result);
        setIsEditing(false);
      } else {
        const errorMsg = Array.isArray(response.ErrorMessage)
          ? response.ErrorMessage.join(", ")
          : typeof response.ErrorMessage === "object"
            ? Object.values(response.ErrorMessage).flat().join(", ")
            : "Failed to update profile";
        Alert.alert("Error", errorMsg);
      }
    } catch (error) {
      Alert.alert("Error", "An unexpected error occurred");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (profile) {
      setEmergencyContactName(profile.emergency_contact_name || "");
      setEmergencyContactPhone(profile.emergency_contact_phone || "");
      setVehicleModel(profile.vehicle_model || "");
      setVehicleColor(profile.vehicle_color || "");
    }
    setIsEditing(false);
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
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Failed to load profile</Text>
        <Button onPress={loadProfile} style={{ marginTop: Spacing.lg }}>
          Retry
        </Button>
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
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
          {!isEditing && (
            <Button
              variant="outline"
              size="sm"
              onPress={() => setIsEditing(true)}
            >
              Edit
            </Button>
          )}
        </View>

        {/* Personal Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Information</Text>

          <View style={styles.infoRow}>
            <Text style={styles.label}>Name</Text>
            <Text style={styles.value}>
              {profile.first_name} {profile.last_name}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{profile.email}</Text>
          </View>

          {profile.phone_number && (
            <View style={styles.infoRow}>
              <Text style={styles.label}>Phone</Text>
              <Text style={styles.value}>{profile.phone_number}</Text>
            </View>
          )}

          {profile.date_of_birth && (
            <View style={styles.infoRow}>
              <Text style={styles.label}>Date of Birth</Text>
              <Text style={styles.value}>{profile.date_of_birth}</Text>
            </View>
          )}
        </View>

        {/* Status Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Status</Text>

          <View style={styles.infoRow}>
            <Text style={styles.label}>Operational Status</Text>
            <View
              style={[
                styles.badge,
                { backgroundColor: getStatusColor(profile.operational_status) },
              ]}
            >
              <Text style={styles.badgeText}>
                {getStatusText(profile.operational_status)}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.label}>Availability</Text>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: getStatusColor(profile.availability_status),
                },
              ]}
            >
              <Text style={styles.badgeText}>
                {getStatusText(profile.availability_status)}
              </Text>
            </View>
          </View>
        </View>

        {/* Emergency Contact */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Emergency Contact</Text>

          {isEditing ? (
            <>
              <Input
                label="Contact Name"
                placeholder="Enter emergency contact name"
                value={emergencyContactName}
                onChangeText={setEmergencyContactName}
              />
              <Input
                label="Contact Phone"
                placeholder="Enter emergency contact phone"
                value={emergencyContactPhone}
                onChangeText={setEmergencyContactPhone}
                keyboardType="phone-pad"
              />
            </>
          ) : (
            <>
              <View style={styles.infoRow}>
                <Text style={styles.label}>Name</Text>
                <Text style={styles.value}>
                  {profile.emergency_contact_name || "Not provided"}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.label}>Phone</Text>
                <Text style={styles.value}>
                  {profile.emergency_contact_phone || "Not provided"}
                </Text>
              </View>
            </>
          )}
        </View>

        {/* Vehicle Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Vehicle Information</Text>

          <View style={styles.infoRow}>
            <Text style={styles.label}>Type</Text>
            <Text style={styles.value}>
              {getStatusText(profile.vehicle_type)}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.label}>Number</Text>
            <Text style={styles.value}>{profile.vehicle_number}</Text>
          </View>

          {isEditing ? (
            <>
              <Input
                label="Model"
                placeholder="Enter vehicle model"
                value={vehicleModel}
                onChangeText={setVehicleModel}
              />
              <Input
                label="Color"
                placeholder="Enter vehicle color"
                value={vehicleColor}
                onChangeText={setVehicleColor}
              />
            </>
          ) : (
            <>
              <View style={styles.infoRow}>
                <Text style={styles.label}>Model</Text>
                <Text style={styles.value}>
                  {profile.vehicle_model || "Not provided"}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.label}>Color</Text>
                <Text style={styles.value}>
                  {profile.vehicle_color || "Not provided"}
                </Text>
              </View>
            </>
          )}
        </View>

        {/* Company Information */}
        {profile.company_name && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Company</Text>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Company Name</Text>
              <Text style={styles.value}>{profile.company_name}</Text>
            </View>
          </View>
        )}

        {/* Action Buttons */}
        {isEditing && (
          <View style={styles.actions}>
            <Button
              variant="outline"
              onPress={handleCancel}
              style={styles.actionButton}
            >
              Cancel
            </Button>
            <Button
              onPress={handleSave}
              isLoading={isSaving}
              style={styles.actionButton}
            >
              Save Changes
            </Button>
          </View>
        )}

        <View style={styles.backButtonContainer}>
          <Button variant="outline" onPress={() => router.back()}>
            Back to Home
          </Button>
        </View>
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
    padding: Spacing.lg,
  },
  loadingText: {
    fontSize: FontSizes.md,
    color: Colors.textSecondary,
  },
  errorText: {
    fontSize: FontSizes.md,
    color: Colors.error,
  },
  content: {
    padding: Spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  title: {
    fontSize: FontSizes["2xl"],
    fontWeight: "bold",
    color: Colors.text,
  },
  section: {
    backgroundColor: "white",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "600",
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.xs,
  },
  label: {
    fontSize: FontSizes.sm,
    color: Colors.textSecondary,
    flex: 1,
  },
  value: {
    fontSize: FontSizes.sm,
    fontWeight: "500",
    color: Colors.text,
    flex: 2,
    textAlign: "right",
  },
  badge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  badgeText: {
    color: "white",
    fontSize: FontSizes.xs,
    fontWeight: "600",
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  actionButton: {
    flex: 1,
  },
  backButtonContainer: {
    marginTop: Spacing.md,
  },
});
