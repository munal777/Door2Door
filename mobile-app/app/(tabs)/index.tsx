/**
 * Home Screen (Main Consumer Dashboard)
 */

import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ImageBackground,
  TouchableOpacity,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { Bell, Calculator, Package2 } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { ActionCard } from "@/components/ui/ActionCard";
import { ShipmentCard } from "@/components/ui/ShipmentCard";
import { TrackingInput } from "@/components/ui/TrackingInput";
import { Colors, Spacing, FontSizes } from "@/constants/theme";

export default function HomeScreen() {
  const { user } = useAuth();

  const handleTrackingSubmit = (trackingCode: string) => {
    Alert.alert("Track Shipment", `Tracking: ${trackingCode}`);
    // TODO: Navigate to tracking screen with code
  };

  const handleScanCode = () => {
    Alert.alert("Scan Code", "Camera scanner would open here");
    // TODO: Implement barcode scanner
  };

  const handleEstimatePrice = () => {
    Alert.alert("Estimate Price", "Price calculator coming soon");
    // TODO: Navigate to price estimation screen
  };

  const handleCreateShipment = () => {
    Alert.alert("Create Shipment", "Shipment creation coming soon");
    // TODO: Navigate to create shipment screen
  };

  const handleShipmentPress = (trackingNumber: string) => {
    Alert.alert("Shipment Details", `View details for ${trackingNumber}`);
    // TODO: Navigate to shipment details screen
  };

  return (
    <View style={styles.container}>
      {/* Header with Brand Color */}
      <View style={[styles.topHeader, { backgroundColor: Colors.primary }]}>
        <Text style={styles.logo}>Door2Door</Text>
        <TouchableOpacity style={styles.notificationButton}>
          <Bell size={24} color="#FFFFFF" strokeWidth={2} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section with Background Image */}
        <ImageBackground
          source={require("@/assets/bg.jpg")}
          style={styles.heroSection}
          imageStyle={styles.heroImage}
          resizeMode="cover"
        >
          {/* Tracking Card */}
          <View style={styles.trackingCard}>
            <Text style={styles.trackingTitle}>
              Track your Door2Door shipment
            </Text>
            <View style={styles.trackingInputContainer}>
              <TrackingInput
                onSubmit={handleTrackingSubmit}
                onScan={handleScanCode}
              />
            </View>
          </View>
        </ImageBackground>

        {/* Main Content */}
        <View style={[styles.content, { backgroundColor: Colors.background }]}>
          {/* Let's Get Started Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: Colors.text }]}>
              Let's get Started
            </Text>

            <ActionCard
              icon={Calculator}
              title="Estimate delivery Price"
              onPress={handleEstimatePrice}
            />

            <ActionCard
              icon={Package2}
              title="Create Shipment"
              onPress={handleCreateShipment}
            />
          </View>

          {/* Recent Shipments Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: Colors.text }]}>
                Recent Shipments
              </Text>
              <TouchableOpacity
                onPress={() => router.push("/(tabs)/shipments")}
              >
                <Text style={[styles.viewAllLink, { color: Colors.primary }]}>
                  View All
                </Text>
              </TouchableOpacity>
            </View>

            {/* Sample Shipment - Replace with actual data */}
            <ShipmentCard
              trackingNumber="D2D-7829-XKP"
              location="Lazimpat, Kathmandu"
              status="In Transit"
              onPress={() => handleShipmentPress("D2D-7829-XKP")}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    paddingTop: Spacing.xl,
  },
  logo: {
    fontSize: FontSizes.xxl,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  scrollView: {
    flex: 1,
  },
  heroSection: {
    height: 320,
    justifyContent: "flex-end",
    paddingBottom: Spacing.xl,
  },
  heroImage: {
    resizeMode: "cover",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  trackingCard: {
    backgroundColor: "rgba(60, 60, 60, 0.85)",
    marginHorizontal: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: 16,
    backdropFilter: "blur(10px)",
  },
  trackingTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: Spacing.md,
  },
  trackingInputContainer: {
    width: "100%",
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSizes.xl,
    fontWeight: "bold",
  },
  viewAllLink: {
    fontSize: FontSizes.md,
    fontWeight: "600",
  },
});
