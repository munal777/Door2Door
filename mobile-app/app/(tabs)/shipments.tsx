/**
 * Shipments Screen
 * View all shipments
 */

import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { ArrowRight, CalendarDays, Package, Wallet } from "lucide-react-native";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";
import { orderRequestService } from "@/services/order-request.service";
import { dateTimeService } from "@/services/date-time.service";
import { OrderRequestListItem } from "@/types/order-request";

export default function ShipmentsScreen() {
  const [requests, setRequests] = useState<OrderRequestListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getStatusColor = (statusDisplay: string) => {
    const normalized = statusDisplay.toLowerCase();

    if (normalized === "accepted") return Colors.primary;
    if (normalized === "rejected" || normalized === "expired") {
      return Colors.destructive;
    }

    return Colors.mutedForeground;
  };

  const formatPrice = (value: number | string) => {
    const numeric = typeof value === "number" ? value : Number(value);
    if (Number.isNaN(numeric)) return String(value);
    return `NPR ${numeric.toFixed(2)}`;
  };

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const response = await orderRequestService.getOrderRequestList();

    if (response.IsSuccess && response.Result) {
      setRequests(response.Result);
    } else {
      setError("Unable to load request list.");
      setRequests([]);
    }

    setIsLoading(false);
  }, []);

  const handlePayNow = (request: OrderRequestListItem) => {
    if (!request.order_number) {
      Alert.alert(
        "Order not ready",
        "Payment can start only after a courier accepts your request.",
      );
      return;
    }

    router.push({
      pathname: "/payments/esewa",
      params: { orderNumber: request.order_number },
    });
  };

  useFocusEffect(
    useCallback(() => {
      loadRequests();
    }, [loadRequests]),
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: Colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.title, { color: Colors.text }]}>My Requests</Text>

      {isLoading ? (
        <View style={styles.centerWrap}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      ) : null}

      {!isLoading && error ? (
        <View style={styles.centerWrap}>
          <Text style={[styles.messageText, { color: Colors.destructive }]}>
            {error}
          </Text>
        </View>
      ) : null}

      {!isLoading && !error && requests.length === 0 ? (
        <View style={styles.centerWrap}>
          <Text style={[styles.messageText, { color: Colors.mutedForeground }]}>
            No requests found.
          </Text>
        </View>
      ) : null}

      {!isLoading &&
        !error &&
        requests.map((request) => {
          const hasOrder = Boolean(request.order_number);
          const canPayOnline = hasOrder && request.payment_status !== "paid";

          return (
            <TouchableOpacity
              key={String(request.id)}
              style={[
                styles.requestCard,
                { backgroundColor: Colors.card, borderColor: Colors.border },
              ]}
              activeOpacity={0.8}
              onPress={() => console.log(`View ${request.request_number}`)}
            >
              <View style={styles.cardTopRow}>
                <Text style={[styles.routeText, { color: Colors.text }]}>
                  {request.pickup_city} → {request.delivery_city}
                </Text>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: `${getStatusColor(request.status_display)}20`,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      { color: getStatusColor(request.status_display) },
                    ]}
                  >
                    {request.status_display}
                  </Text>
                </View>
              </View>

              <View style={styles.metaRow}>
                <Wallet
                  size={16}
                  color={Colors.mutedForeground}
                  strokeWidth={2}
                />
                <Text
                  style={[styles.metaText, { color: Colors.mutedForeground }]}
                >
                  {formatPrice(request.estimated_price)}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <Package
                  size={16}
                  color={Colors.mutedForeground}
                  strokeWidth={2}
                />
                <Text
                  style={[styles.metaText, { color: Colors.mutedForeground }]}
                >
                  {request.package_type_display} •{" "}
                  {request.service_type_display}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <CalendarDays
                  size={16}
                  color={Colors.mutedForeground}
                  strokeWidth={2}
                />
                <Text
                  style={[styles.metaText, { color: Colors.mutedForeground }]}
                >
                  Created: {dateTimeService.formatDateTime(request.created_at)}
                </Text>
              </View>

              <View
                style={[styles.cardFooter, { borderTopColor: Colors.border }]}
              >
                <Text
                  style={[styles.footerText, { color: Colors.mutedForeground }]}
                >
                  {request.order_number
                    ? `Order: ${request.order_number}`
                    : `Request Ref: ${request.request_number}`}
                </Text>
                <ArrowRight
                  size={16}
                  color={Colors.mutedForeground}
                  strokeWidth={2}
                />
              </View>

              {hasOrder ? (
                <View style={styles.paymentSection}>
                  <Text
                    style={[
                      styles.paymentStatusText,
                      { color: Colors.mutedForeground },
                    ]}
                  >
                    Payment: {request.payment_status_display || "Pending"}
                  </Text>
                  {canPayOnline ? (
                    <TouchableOpacity
                      style={[
                        styles.payButton,
                        { backgroundColor: Colors.primary },
                      ]}
                      onPress={() => handlePayNow(request)}
                      activeOpacity={0.85}
                    >
                      <Text
                        style={[
                          styles.payButtonText,
                          { color: Colors.primaryForeground },
                        ]}
                      >
                        Pay with eSewa
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
  },
  title: {
    fontSize: FontSizes.xxl,
    fontWeight: "bold",
    marginBottom: Spacing.lg,
  },
  centerWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl,
  },
  messageText: {
    fontSize: FontSizes.md,
    textAlign: "center",
  },
  requestCard: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  routeText: {
    fontSize: FontSizes.md,
    fontWeight: "600",
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  statusText: {
    fontSize: FontSizes.sm,
    fontWeight: "600",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  metaText: {
    fontSize: FontSizes.sm,
    flex: 1,
  },
  cardFooter: {
    marginTop: Spacing.xs,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  footerText: {
    fontSize: FontSizes.sm,
    fontWeight: "500",
    flex: 1,
  },
  paymentSection: {
    marginTop: Spacing.xs,
    gap: Spacing.xs,
  },
  paymentStatusText: {
    fontSize: FontSizes.sm,
    fontWeight: "500",
  },
  payButton: {
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.sm,
    alignItems: "center",
  },
  payButtonText: {
    fontSize: FontSizes.md,
    fontWeight: "700",
  },
});
