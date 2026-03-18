import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ImageBackground,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { router } from "expo-router";
import { User, Calculator, Package2 } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { ActionCard } from "@/components/ui/ActionCard";
import { ShipmentCard } from "@/components/ui/ShipmentCard";
import { TrackingInput } from "@/components/ui/TrackingInput";
import { Colors, Spacing, FontSizes } from "@/constants/theme";

export default function HomeScreen() {
  const { user } = useAuth();
  const tabBarHeight = useBottomTabBarHeight();

  const handleTrackingSubmit = (trackingCode: string) => {
    const normalizedOrderNumber = trackingCode.trim().toUpperCase();
    if (!normalizedOrderNumber) return;

    router.push({
      pathname: "/(tabs)/track",
      params: { orderNumber: normalizedOrderNumber },
    });
  };

  const handleScanCode = () => {
    router.push("/(tabs)/track");
  };

  const handleEstimatePrice = () => {
    router.push("/pricing/estimate");
  };

  const handleCreateShipment = () => {
    router.push("/order-request/create");
  };

  const handleOpenProfile = () => {
    router.push("/(tabs)/profile");
  };

  const handleShipmentPress = (trackingNumber: string) => {
    router.push({
      pathname: "/(tabs)/track",
      params: { orderNumber: trackingNumber.trim().toUpperCase() },
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={[styles.topHeader, { backgroundColor: Colors.background }]}>
        <Text style={styles.logo}>Door2Door</Text>
        <TouchableOpacity
          style={styles.profileButton}
          onPress={handleOpenProfile}
          activeOpacity={0.8}
        >
          <User size={22} color={Colors.primary} strokeWidth={2.2} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: tabBarHeight + Spacing.lg },
        ]}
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
    </SafeAreaView>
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
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  logo: {
    fontSize: FontSizes.xxl,
    fontWeight: "bold",
    color: Colors.text,
  },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Spacing.xl,
  },
  heroSection: {
    height: 250,
    justifyContent: "flex-end",
    paddingBottom: Spacing.md,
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
    marginHorizontal: Spacing.md,
    padding: Spacing.md,
    borderRadius: 14,
    backdropFilter: "blur(10px)",
  },
  trackingTitle: {
    fontSize: FontSizes.md,
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: Spacing.xs,
  },
  trackingInputContainer: {
    width: "100%",
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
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
