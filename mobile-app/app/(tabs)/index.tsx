import React from "react";
import {
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { router, useFocusEffect } from "expo-router";
import { Calculator, Package2, User } from "lucide-react-native";
import { ActionCard } from "@/components/ui/ActionCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TrackingInput } from "@/components/ui/TrackingInput";
import { ShipmentCard } from "@/components/ui/ShipmentCard";
import { Colors, FontSizes, Spacing, BorderRadius } from "@/constants/theme";
import { orderRequestService } from "@/services/order-request.service";
import { OrderRequestListItem } from "@/types/order-request";

export default function HomeScreen() {
  const tabBarHeight = useBottomTabBarHeight();
  const [recentOrders, setRecentOrders] = React.useState<
    OrderRequestListItem[]
  >([]);

  useFocusEffect(
    React.useCallback(() => {
      orderRequestService.getOrderRequestList().then((res) => {
        if (res.IsSuccess && res.Result) {
          const latestRequests = [...res.Result]
            .sort(
              (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime(),
            )
            .slice(0, 2);

          setRecentOrders(latestRequests);
        } else {
          setRecentOrders([]);
        }
      });
    }, []),
  );

  const handleTrackingSubmit = (trackingCode: string) => {
    const normalized = trackingCode.trim().toUpperCase();
    if (!normalized) return;
    router.push({
      pathname: "/(tabs)/track",
      params: { orderNumber: normalized },
    });
  };

  const getShipmentTabForOrder = (
    order: OrderRequestListItem,
  ): "requested" | "accepted" => {
    const isAcceptedDisplay =
      order.status_display?.toLowerCase() === "accepted";
    return order.order_number || isAcceptedDisplay ? "accepted" : "requested";
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Top header */}
      <View style={styles.topHeader}>
        <Image source={require("@/assets/logo.png")} style={styles.brandLogo} />
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.iconBtn, styles.profileBtn]}
            onPress={() => router.push("/(tabs)/profile")}
            activeOpacity={0.8}
          >
            <User size={20} color={Colors.primary} strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: tabBarHeight + Spacing.lg }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero tracking section */}
        <ImageBackground
          source={require("@/assets/bg.jpg")}
          style={styles.heroSection}
          imageStyle={styles.heroImage}
          resizeMode="cover"
        >
          <View style={styles.heroOverlay} />
          <View style={styles.trackingCard}>
            <Text style={styles.trackingLabel}>Track your shipment</Text>
            <TrackingInput onSubmit={handleTrackingSubmit} />
          </View>
        </ImageBackground>

        {/* Main content */}
        <View style={styles.content}>
          {/* Quick Actions */}
          <View style={styles.section}>
            <SectionHeader title="Quick Actions" />
            <ActionCard
              icon={Calculator}
              title="Estimate Delivery Price"
              subtitle="Get an instant price quote"
              onPress={() => router.push("/pricing/estimate")}
            />
            <ActionCard
              icon={Package2}
              title="Create Shipment"
              subtitle="Send a parcel anywhere"
              onPress={() => router.push("/order-request/create")}
            />
          </View>

          {/* Recent orders */}
          {recentOrders.length > 0 ? (
            <View style={[styles.section, { paddingBottom: Spacing.xl }]}>
              <SectionHeader
                title="Recent Orders"
                actionLabel="See All"
                onAction={() =>
                  router.push({
                    pathname: "/(tabs)/shipments",
                    params: { tab: "requested" },
                  })
                }
              />
              <View style={{ gap: Spacing.sm }}>
                {recentOrders.map((order) => (
                  <ShipmentCard
                    key={order.id}
                    trackingNumber={order.order_number || order.request_number}
                    status={order.status_display.toLowerCase()}
                    location={`${order.pickup_city} to ${order.delivery_city}`}
                    onPress={() =>
                      router.push({
                        pathname: "/(tabs)/shipments",
                        params: { tab: getShipmentTabForOrder(order) },
                      })
                    }
                  />
                ))}
              </View>
            </View>
          ) : null}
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
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.sm,
    backgroundColor: Colors.background,
  },
  brandLogo: {
    height: 36,
    width: 152,
    resizeMode: "contain",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  profileBtn: {
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.full,
  },
  scrollView: {
    flex: 1,
  },
  heroSection: {
    height: 260,
    justifyContent: "flex-end",
  },
  heroImage: {
    resizeMode: "cover",
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  trackingCard: {
    margin: Spacing.md,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  trackingLabel: {
    fontSize: FontSizes.md,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
  },
  section: {
    marginBottom: Spacing.lg,
  },
});
