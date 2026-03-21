import React, { useEffect, useState } from "react";
import {
  Text,
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Alert,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { riderService } from "@/services/rider.service";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";
import { Colors, Spacing, BorderRadius, FontSizes } from "@/constants/theme";
import { RiderAssignedOrderSummary, RiderProfile } from "@/types/api";

type AvailabilityStatus = "available" | "busy" | "offline";

export default function RiderDashboardTab() {
  const { user } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [orders, setOrders] = useState<RiderAssignedOrderSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = async () => {
    try {
      const [profileResponse, ordersResponse] = await Promise.all([
        riderService.getProfile(),
        riderService.getAssignedOrders(),
      ]);

      if (profileResponse.IsSuccess && profileResponse.Result) {
        setProfile(profileResponse.Result);
      }

      if (ordersResponse.IsSuccess && ordersResponse.Result) {
        setOrders(ordersResponse.Result);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to load rider dashboard");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  const updateStatus = async (status: AvailabilityStatus) => {
    setIsUpdatingStatus(true);
    try {
      const response = await riderService.updateAvailability({ status });
      if (response.IsSuccess) {
        await loadDashboard();
      } else {
        Alert.alert("Error", "Failed to update availability");
      }
    } catch {
      Alert.alert("Error", "Failed to update availability");
    } finally {
      setIsUpdatingStatus(false);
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
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  const currentStatus = profile?.availability_status || "offline";
  const activeOrders = orders.filter(
    (order) => order.order_status !== "delivered",
  );
  const latestOrder = orders[0];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.heroCard}>
        <Text style={styles.heroTitle}>
          Welcome, {user?.first_name || "Rider"}
        </Text>
        <Text style={styles.heroSubtitle}>
          Your live rider operations dashboard
        </Text>
      </View>

      {profile && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Your Current Status</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Operational</Text>
            <Text style={styles.value}>
              {getStatusText(profile.operational_status)}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Availability</Text>
            <Text style={styles.value}>
              {getStatusText(profile.availability_status)}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Vehicle</Text>
            <Text style={styles.value}>
              {getStatusText(profile.vehicle_type)} • {profile.vehicle_number}
            </Text>
          </View>

          <Text style={styles.sectionCaption}>Quick availability update</Text>
          <View style={styles.quickActions}>
            <Button
              variant={currentStatus === "available" ? "primary" : "outline"}
              onPress={() => updateStatus("available")}
              isLoading={isUpdatingStatus}
              size="sm"
              style={styles.quickButton}
            >
              Available
            </Button>
            <Button
              variant={currentStatus === "busy" ? "primary" : "outline"}
              onPress={() => updateStatus("busy")}
              isLoading={isUpdatingStatus}
              size="sm"
              style={styles.quickButton}
            >
              Busy
            </Button>
            <Button
              variant={currentStatus === "offline" ? "primary" : "outline"}
              onPress={() => updateStatus("offline")}
              isLoading={isUpdatingStatus}
              size="sm"
              style={styles.quickButton}
            >
              Offline
            </Button>
          </View>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Today’s Assignment Summary</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Assigned orders</Text>
          <Text style={styles.value}>{orders.length}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Active orders</Text>
          <Text style={styles.value}>{activeOrders.length}</Text>
        </View>
        {latestOrder ? (
          <Text style={styles.helperText}>
            Latest: {latestOrder.order_number} •{" "}
            {getStatusText(latestOrder.order_status)}
          </Text>
        ) : (
          <Text style={styles.helperText}>No active assignments yet.</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Quick Access</Text>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => router.push("/(tabs)/orders")}
        >
          <Text style={styles.actionButtonText}>Open assigned orders</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => router.push("/(tabs)/pickup-map")}
        >
          <Text style={styles.actionButtonText}>Open live pickup map</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => router.push("/(tabs)/profile")}
        >
          <Text style={styles.actionButtonText}>Manage profile details</Text>
        </TouchableOpacity>
      </View>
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
  },
  loadingText: {
    fontSize: FontSizes.md,
    color: Colors.textSecondary,
  },
  heroCard: {
    backgroundColor: Colors.primary,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  heroTitle: {
    color: Colors.primaryForeground,
    fontSize: FontSizes.xl,
    fontWeight: "700",
  },
  heroSubtitle: {
    color: Colors.primaryForeground,
    opacity: 0.9,
    marginTop: Spacing.xs,
  },
  card: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  quickActions: {
    marginTop: Spacing.xs,
    flexDirection: "row",
    gap: Spacing.sm,
  },
  quickButton: {
    flex: 1,
  },
  sectionCaption: {
    color: Colors.textSecondary,
    fontSize: FontSizes.xs,
    marginTop: Spacing.xs,
    fontWeight: "600",
  },
  cardTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "600",
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
  },
  value: {
    color: Colors.text,
    fontWeight: "600",
    fontSize: FontSizes.sm,
  },
  helperText: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
  },
  actionButton: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.secondary,
  },
  actionButtonText: {
    color: Colors.primary,
    fontWeight: "600",
  },
});
