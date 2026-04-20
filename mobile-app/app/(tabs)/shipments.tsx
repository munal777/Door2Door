import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  ArrowRight,
  CalendarDays,
  Package,
  Package2,
  Wallet,
} from "lucide-react-native";
import {
  Colors,
  Spacing,
  FontSizes,
  BorderRadius,
  Shadows,
} from "@/constants/theme";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/hooks/useToast";
import { orderRequestService } from "@/services/order-request.service";
import { dateTimeService } from "@/services/date-time.service";
import {
  OrderPaymentStatus,
  OrderRequestListItem,
} from "@/types/order-request";

const PAYABLE_ESEWA_STATUSES: readonly OrderPaymentStatus[] = [
  "pending",
  "failed",
  "refunded",
];

const formatPrice = (value: number | string) => {
  const numeric = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(numeric)) return String(value);
  return `NPR ${numeric.toFixed(2)}`;
};

type TabType = "requested" | "accepted";

export default function ShipmentsScreen() {
  const [toastRef, toast] = useToast();
  const { tab } = useLocalSearchParams<{ tab?: string | string[] }>();
  const [requests, setRequests] = useState<OrderRequestListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("requested");

  const requestedTab = Array.isArray(tab) ? tab[0] : tab;

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const response = await orderRequestService.getOrderRequestList();
    if (response.IsSuccess && response.Result) {
      setRequests(response.Result);
    } else {
      setError("Unable to load your requests. Please try again.");
      setRequests([]);
    }
    setIsLoading(false);
  }, []);

  const handlePayNow = (request: OrderRequestListItem) => {
    if (!request.order_number) {
      toast.warning(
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

  useFocusEffect(
    useCallback(() => {
      if (requestedTab === "accepted" || requestedTab === "requested") {
        setActiveTab(requestedTab);
      }
    }, [requestedTab]),
  );

  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      const isAcceptedDisplay =
        req.status_display?.toLowerCase() === "accepted";
      if (activeTab === "accepted") {
        return req.order_number || isAcceptedDisplay;
      } else {
        return !req.order_number && !isAcceptedDisplay;
      }
    });
  }, [requests, activeTab]);

  return (
    <View style={styles.container}>
      <Toast ref={toastRef} />

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <View style={styles.tabsInner}>
          <TouchableOpacity
            style={[
              styles.tabBtn,
              activeTab === "requested" && styles.tabBtnActive,
            ]}
            onPress={() => setActiveTab("requested")}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "requested" && styles.tabTextActive,
              ]}
            >
              Pending Approval
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tabBtn,
              activeTab === "accepted" && styles.tabBtnActive,
            ]}
            onPress={() => setActiveTab("accepted")}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "accepted" && styles.tabTextActive,
              ]}
            >
              Accepted Orders
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={Colors.primary} size="large" />
            <Text style={styles.loadingText}>Loading your requests…</Text>
          </View>
        ) : error ? (
          <EmptyState
            Icon={Package2}
            title="Couldn't load shipments"
            subtitle={error}
            actionLabel="Retry"
            onAction={loadRequests}
          />
        ) : filteredRequests.length === 0 ? (
          <EmptyState
            Icon={Package2}
            title={
              activeTab === "requested"
                ? "No pending requests"
                : "No accepted orders"
            }
            subtitle={
              activeTab === "requested"
                ? "Create a shipment request to get started."
                : "None of your requests have been accepted yet."
            }
            actionLabel={
              activeTab === "requested" ? "Create Shipment" : undefined
            }
            onAction={
              activeTab === "requested"
                ? () => router.push("/order-request/create")
                : undefined
            }
          />
        ) : (
          filteredRequests.map((request) => {
            const hasOrder = Boolean(request.order_number);
            const isEsewaPayment = request.payment_method === "esewa";
            const fallbackCanPayOnline =
              isEsewaPayment &&
              request.payment_status !== null &&
              PAYABLE_ESEWA_STATUSES.includes(request.payment_status);
            const canPayOnline =
              hasOrder && (request.can_pay_with_esewa ?? fallbackCanPayOnline);
            const isRetryPayment = request.payment_status === "failed";

            return (
              <View key={String(request.id)} style={styles.card}>
                {/* Top row */}
                <View style={styles.cardTopRow}>
                  <Text style={styles.routeText} numberOfLines={1}>
                    {request.pickup_city} → {request.delivery_city}
                  </Text>
                  <StatusBadge status={request.status_display} />
                </View>

                {/* Meta rows */}
                <View style={styles.metaRow}>
                  <Wallet
                    size={14}
                    color={Colors.mutedForeground}
                    strokeWidth={2}
                  />
                  <Text style={styles.metaText}>
                    {formatPrice(request.estimated_price)}
                  </Text>
                </View>

                <View style={styles.metaRow}>
                  <Package
                    size={14}
                    color={Colors.mutedForeground}
                    strokeWidth={2}
                  />
                  <Text style={styles.metaText}>
                    {request.package_type_display} ·{" "}
                    {request.service_type_display}
                  </Text>
                </View>

                <View style={styles.metaRow}>
                  <CalendarDays
                    size={14}
                    color={Colors.mutedForeground}
                    strokeWidth={2}
                  />
                  <Text style={styles.metaText}>
                    {dateTimeService.formatDateTime(request.created_at)}
                  </Text>
                </View>

                {/* Footer */}
                <View style={styles.cardFooter}>
                  <Text style={styles.refText}>
                    {request.order_number
                      ? `Order: ${request.order_number}`
                      : `Ref: ${request.request_number}`}
                  </Text>
                  <ArrowRight
                    size={14}
                    color={Colors.mutedForeground}
                    strokeWidth={2}
                  />
                </View>

                {/* Payment section */}
                {hasOrder ? (
                  <View style={styles.paymentSection}>
                    <View style={styles.paymentStatusRow}>
                      <Text style={styles.paymentLabel}>Payment</Text>
                      <StatusBadge
                        status={request.payment_status_display || "Pending"}
                        size="sm"
                      />
                    </View>
                    {request.payment_method_display ? (
                      <Text style={styles.paymentMethodText}>
                        Method: {request.payment_method_display}
                      </Text>
                    ) : null}
                    {canPayOnline ? (
                      <TouchableOpacity
                        style={styles.payButton}
                        onPress={() => handlePayNow(request)}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.payButtonText}>
                          {isRetryPayment
                            ? "Retry eSewa Payment"
                            : "Pay with eSewa"}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.muted },
  tabsContainer: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    backgroundColor: Colors.background,
  },
  tabsInner: {
    flexDirection: "row",
    backgroundColor: Colors.muted,
    borderRadius: BorderRadius.lg,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: Spacing.sm + 2,
    alignItems: "center",
    borderRadius: BorderRadius.md,
  },
  tabBtnActive: {
    backgroundColor: Colors.card,
    ...Shadows.sm,
  },
  tabText: {
    fontSize: FontSizes.sm,
    fontWeight: "600",
    color: Colors.mutedForeground,
  },
  tabTextActive: {
    color: Colors.text,
  },
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  center: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxl,
    gap: Spacing.sm,
  },
  loadingText: { fontSize: FontSizes.sm, color: Colors.mutedForeground },
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
    ...Shadows.sm,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  routeText: {
    fontSize: FontSizes.md,
    fontWeight: "700",
    color: Colors.text,
    flex: 1,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  metaText: {
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
    flex: 1,
  },
  cardFooter: {
    marginTop: 2,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  refText: {
    fontSize: FontSizes.xs,
    fontWeight: "500",
    color: Colors.mutedForeground,
    flex: 1,
  },
  paymentSection: {
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  paymentStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  paymentLabel: {
    fontSize: FontSizes.sm,
    fontWeight: "600",
    color: Colors.text,
  },
  paymentMethodText: {
    fontSize: FontSizes.xs,
    color: Colors.mutedForeground,
  },
  payButton: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.sm,
    alignItems: "center",
    marginTop: Spacing.xs,
  },
  payButtonText: {
    color: Colors.primaryForeground,
    fontSize: FontSizes.sm,
    fontWeight: "700",
  },
});
