import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { riderService } from "@/services/rider.service";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Colors, Spacing, BorderRadius, FontSizes } from "@/constants/theme";
import { RiderProfile } from "@/types/api";

export default function ProfileTab() {
  const { logout } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [vehicleColor, setVehicleColor] = useState("");

  const loadProfile = async () => {
    try {
      const response = await riderService.getProfile();
      if (response.IsSuccess && response.Result) {
        setProfile(response.Result);
        setEmergencyContactName(response.Result.emergency_contact_name || "");
        setEmergencyContactPhone(response.Result.emergency_contact_phone || "");
        setVehicleModel(response.Result.vehicle_model || "");
        setVehicleColor(response.Result.vehicle_color || "");
      }
    } catch {
      Alert.alert("Error", "Failed to load profile");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const getStatusText = (status: string) => {
    return status
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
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

      if (response.IsSuccess && response.Result) {
        setProfile(response.Result);
        setIsEditing(false);
        Alert.alert("Success", "Profile updated successfully");
      } else {
        Alert.alert("Error", "Unable to update profile");
      }
    } catch {
      Alert.alert("Error", "Unable to update profile");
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
        <Text style={styles.loadingText}>Profile unavailable</Text>
        <Button variant="outline" onPress={loadProfile}>
          Retry
        </Button>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={loadProfile} />
      }
    >
      <View style={styles.headerCard}>
        <Text style={styles.name}>
          {profile.first_name} {profile.last_name}
        </Text>
        <Text style={styles.email}>{profile.email}</Text>
        <Text style={styles.statusText}>
          {getStatusText(profile.operational_status)} •{" "}
          {getStatusText(profile.availability_status)}
        </Text>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Emergency Contact</Text>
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
        {isEditing ? (
          <>
            <Input
              label="Contact Name"
              value={emergencyContactName}
              onChangeText={setEmergencyContactName}
              placeholder="Emergency contact name"
            />
            <Input
              label="Contact Phone"
              value={emergencyContactPhone}
              onChangeText={setEmergencyContactPhone}
              placeholder="Emergency contact phone"
              keyboardType="phone-pad"
            />
          </>
        ) : (
          <>
            <Text style={styles.itemLabel}>Name</Text>
            <Text style={styles.itemValue}>
              {profile.emergency_contact_name || "Not provided"}
            </Text>
            <Text style={styles.itemLabel}>Phone</Text>
            <Text style={styles.itemValue}>
              {profile.emergency_contact_phone || "Not provided"}
            </Text>
          </>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Vehicle</Text>
        <Text style={styles.itemLabel}>Type</Text>
        <Text style={styles.itemValue}>
          {getStatusText(profile.vehicle_type)}
        </Text>
        <Text style={styles.itemLabel}>Number</Text>
        <Text style={styles.itemValue}>{profile.vehicle_number}</Text>

        {isEditing ? (
          <>
            <Input
              label="Model"
              value={vehicleModel}
              onChangeText={setVehicleModel}
              placeholder="Vehicle model"
            />
            <Input
              label="Color"
              value={vehicleColor}
              onChangeText={setVehicleColor}
              placeholder="Vehicle color"
            />
          </>
        ) : (
          <>
            <Text style={styles.itemLabel}>Model</Text>
            <Text style={styles.itemValue}>
              {profile.vehicle_model || "Not provided"}
            </Text>
            <Text style={styles.itemLabel}>Color</Text>
            <Text style={styles.itemValue}>
              {profile.vehicle_color || "Not provided"}
            </Text>
          </>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Rider Workspace</Text>
        <Button
          variant="outline"
          onPress={() => router.push("/(tabs)/orders" as any)}
        >
          Open Assigned Orders
        </Button>
        <Button
          variant="outline"
          onPress={() => router.push("/(tabs)/pickup-map" as any)}
        >
          Open Live Pickup Map
        </Button>
      </View>

      {isEditing ? (
        <View style={styles.editActions}>
          <Button
            variant="outline"
            onPress={handleCancel}
            style={styles.halfButton}
          >
            Cancel
          </Button>
          <Button
            onPress={handleSave}
            isLoading={isSaving}
            style={styles.halfButton}
          >
            Save
          </Button>
        </View>
      ) : (
        <Button variant="outline" onPress={logout}>
          Logout
        </Button>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.background,
    gap: Spacing.sm,
    padding: Spacing.lg,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: FontSizes.md,
  },
  headerCard: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  name: {
    color: Colors.primaryForeground,
    fontSize: FontSizes.xl,
    fontWeight: "700",
  },
  email: {
    color: Colors.primaryForeground,
    marginTop: Spacing.xs,
    fontSize: FontSizes.sm,
  },
  statusText: {
    color: Colors.primaryForeground,
    marginTop: Spacing.sm,
    fontSize: FontSizes.sm,
  },
  section: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: FontSizes.lg,
    fontWeight: "600",
  },
  itemLabel: {
    color: Colors.textSecondary,
    fontSize: FontSizes.xs,
    marginTop: Spacing.xs,
  },
  itemValue: {
    color: Colors.text,
    fontSize: FontSizes.md,
    fontWeight: "500",
  },
  editActions: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  halfButton: {
    flex: 1,
  },
});
