import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import { Button } from "@/components/ui/Button";
import { BorderRadius, Colors, FontSizes, Spacing } from "@/constants/theme";
import { riderService } from "@/services/rider.service";
import {
  RiderAssignedOrderDetail,
  RiderAssignedOrderSummary,
  RiderOrderStatusUpdateRequest,
} from "@/types/api";

type RiderOrderStatus =
  | "pickup_assigned"
  | "picked_up"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | string;

const STATUS_TRANSITION_MAP: Record<
  string,
  RiderOrderStatusUpdateRequest["status"][]
> = {
  pickup_assigned: ["picked_up"],
  picked_up: ["in_transit"],
  in_transit: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
};

const STATUS_LABELS: Record<string, string> = {
  pickup_assigned: "Pickup Assigned",
  picked_up: "Picked Up",
  in_transit: "In Transit",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
};

function getStatusText(status: string) {
  return (
    STATUS_LABELS[status] ||
    status
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
  );
}

export default function OrdersTab() {
  const router = useRouter();
  const [orders, setOrders] = useState<RiderAssignedOrderSummary[]>([]);
  const [selectedOrderNumber, setSelectedOrderNumber] = useState<string | null>(
    null,
  );
  const [selectedOrder, setSelectedOrder] =
    useState<RiderAssignedOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const selectedOrderSummary = useMemo(
    () =>
      orders.find((item) => item.order_number === selectedOrderNumber) || null,
    [orders, selectedOrderNumber],
  );

  const availableTransitions = useMemo(() => {
    const status = selectedOrder?.order_status;
    if (!status) return [];
    return STATUS_TRANSITION_MAP[status] || [];
  }, [selectedOrder?.order_status]);

  const loadOrders = async () => {
    try {
      const response = await riderService.getAssignedOrders();
      if (response.IsSuccess && response.Result) {
        setOrders(response.Result);
        if (!selectedOrderNumber && response.Result.length > 0) {
          setSelectedOrderNumber(response.Result[0].order_number);
        }
        if (response.Result.length === 0) {
          setSelectedOrderNumber(null);
          setSelectedOrder(null);
        }
      }
    } catch {
      Alert.alert("Error", "Failed to load assigned orders.");
    }
  };

  const loadOrderDetail = async (orderNumber: string) => {
    try {
      const response = await riderService.getAssignedOrderDetail(orderNumber);
      if (response.IsSuccess && response.Result) {
        setSelectedOrder(response.Result);
      }
    } catch {
      Alert.alert("Error", "Failed to load order details.");
    }
  };

  const loadAll = async () => {
    setIsLoading(true);
    await loadOrders();
    setIsLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (!selectedOrderNumber) {
      setSelectedOrder(null);
      return;
    }

    loadOrderDetail(selectedOrderNumber);
  }, [selectedOrderNumber]);

  const updateStatus = async (
    nextStatus: RiderOrderStatusUpdateRequest["status"],
  ) => {
    if (!selectedOrderNumber || !selectedOrder) return;

    const locationCity =
      nextStatus === "delivered"
        ? selectedOrder.receiver_city
        : selectedOrder.sender_city;

    setIsUpdatingStatus(true);
    try {
      const response = await riderService.updateAssignedOrderStatus(
        selectedOrderNumber,
        {
          status: nextStatus,
          remarks: `Status updated to ${getStatusText(nextStatus)} from rider app.`,
          location_city: locationCity,
        },
      );

      if (response.IsSuccess) {
        Alert.alert("Updated", `Order is now ${getStatusText(nextStatus)}.`);
        await loadOrders();
        await loadOrderDetail(selectedOrderNumber);
      } else {
        Alert.alert("Update failed", "Unable to update order status.");
      }
    } catch {
      Alert.alert("Update failed", "Unable to update order status.");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.loadingText}>Loading assigned orders...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadAll();
          }}
        />
      }
    >
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Assigned Orders</Text>
        {orders.length === 0 ? (
          <Text style={styles.helperText}>No active orders assigned yet.</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.chipRow}>
              {orders.map((order) => (
                <TouchableOpacity
                  key={order.order_number}
                  style={[
                    styles.orderChip,
                    selectedOrderNumber === order.order_number &&
                      styles.orderChipSelected,
                  ]}
                  onPress={() => setSelectedOrderNumber(order.order_number)}
                >
                  <Text
                    style={[
                      styles.orderChipText,
                      selectedOrderNumber === order.order_number &&
                        styles.orderChipTextSelected,
                    ]}
                  >
                    {order.order_number}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        )}
      </View>

      {selectedOrder && (
        <>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Order Summary</Text>
            <Text style={styles.valueText}>
              Status: {getStatusText(selectedOrder.order_status)}
            </Text>
            <Text style={styles.helperText}>
              Package: {selectedOrder.package_type}
            </Text>
            <Text style={styles.helperText}>
              Service: {selectedOrder.service_type}
            </Text>
            <Text style={styles.helperText}>
              Price: {selectedOrder.total_price}
            </Text>
            {selectedOrder.notes ? (
              <Text style={styles.helperText}>Note: {selectedOrder.notes}</Text>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pickup & Delivery</Text>
            <Text style={styles.sectionLabel}>Pickup</Text>
            <Text style={styles.valueText}>{selectedOrder.sender_name}</Text>
            <Text style={styles.helperText}>{selectedOrder.sender_phone}</Text>
            <Text style={styles.helperText}>
              {selectedOrder.sender_address}
            </Text>
            <Text style={styles.helperText}>
              {selectedOrder.sender_city}, {selectedOrder.sender_state}
            </Text>

            <Text style={styles.sectionLabel}>Delivery</Text>
            <Text style={styles.valueText}>{selectedOrder.receiver_name}</Text>
            <Text style={styles.helperText}>
              {selectedOrder.receiver_phone}
            </Text>
            <Text style={styles.helperText}>
              {selectedOrder.receiver_address}
            </Text>
            <Text style={styles.helperText}>
              {selectedOrder.receiver_city}, {selectedOrder.receiver_state}
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Order Actions</Text>
            <Button
              variant="outline"
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/pickup-map",
                  params: { orderNumber: selectedOrder.order_number },
                } as any)
              }
            >
              Open Pickup Route on Map
            </Button>
            {availableTransitions.length === 0 ? (
              <Text style={styles.helperText}>
                No next action available for current status.
              </Text>
            ) : (
              <View style={styles.actionsContainer}>
                {availableTransitions.map((status) => (
                  <Button
                    key={status}
                    onPress={() => updateStatus(status)}
                    isLoading={isUpdatingStatus}
                  >
                    Mark {getStatusText(status)}
                  </Button>
                ))}
              </View>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Tracking History</Text>
            {selectedOrder.tracking_history.length === 0 ? (
              <Text style={styles.helperText}>No tracking updates yet.</Text>
            ) : (
              selectedOrder.tracking_history.map((item, index) => (
                <View
                  key={`${item.created_at}-${index}`}
                  style={styles.timelineItem}
                >
                  <Text style={styles.valueText}>
                    {getStatusText(item.status)}
                  </Text>
                  <Text style={styles.helperText}>
                    {item.remarks || "No remarks"}
                  </Text>
                  <Text style={styles.helperText}>{item.location_city}</Text>
                  <Text style={styles.timeText}>
                    {new Date(item.created_at).toLocaleString()}
                  </Text>
                </View>
              ))
            )}
          </View>
        </>
      )}

      {!selectedOrder && orders.length > 0 && selectedOrderSummary && (
        <View style={styles.card}>
          <Text style={styles.helperText}>
            Loading details for {selectedOrderSummary.order_number}...
          </Text>
        </View>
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
  },
  loadingText: {
    fontSize: FontSizes.md,
    color: Colors.textSecondary,
  },
  card: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardTitle: {
    color: Colors.text,
    fontSize: FontSizes.lg,
    fontWeight: "700",
  },
  chipRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  orderChip: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.secondary,
  },
  orderChipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  orderChipText: {
    color: Colors.primary,
    fontSize: FontSizes.sm,
    fontWeight: "600",
  },
  orderChipTextSelected: {
    color: Colors.primaryForeground,
  },
  sectionLabel: {
    marginTop: Spacing.xs,
    color: Colors.textSecondary,
    fontSize: FontSizes.xs,
    fontWeight: "600",
  },
  valueText: {
    color: Colors.text,
    fontSize: FontSizes.md,
    fontWeight: "600",
  },
  helperText: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
  },
  actionsContainer: {
    gap: Spacing.sm,
  },
  timelineItem: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    backgroundColor: Colors.secondary,
    gap: Spacing.xs,
  },
  timeText: {
    color: Colors.textSecondary,
    fontSize: FontSizes.xs,
  },
});
