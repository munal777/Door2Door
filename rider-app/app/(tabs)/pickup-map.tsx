import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import * as Location from "expo-location";
import { Layers3, LocateFixed, Route } from "lucide-react-native";

import { Button } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BorderRadius, Colors, FontSizes, Spacing } from "@/constants/theme";
import { riderService } from "@/services/rider.service";
import { storage } from "@/services/storage.service";
import {
  RiderAssignedOrderDetail,
  RiderAssignedOrderSummary,
  RiderLocationUpdatePayload,
} from "@/types/api";

type LatLng = { latitude: number; longitude: number };

type SocketMessage = {
  type?: string;
  latitude?: string | number;
  longitude?: string | number;
  [key: string]: any;
};

const ACTIVE_PICKUP_STATUSES = [
  "pickup_assigned",
  "picked_up",
  "in_transit",
  "out_for_delivery",
];

function decodePolyline(encoded: string): LatLng[] {
  const points: LatLng[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }

  return points;
}

function parseCoordinate(
  lat?: string | null,
  lng?: string | null,
): LatLng | null {
  if (!lat || !lng) return null;
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (Number.isNaN(latitude) || Number.isNaN(longitude)) return null;
  return { latitude, longitude };
}

export default function PickupMapTab() {
  const { orderNumber } = useLocalSearchParams<{
    orderNumber?: string | string[];
  }>();
  const requestedOrderNumber = Array.isArray(orderNumber)
    ? orderNumber[0]
    : orderNumber;

  const [orders, setOrders] = useState<RiderAssignedOrderSummary[]>([]);
  const [selectedOrderNumber, setSelectedOrderNumber] = useState<string | null>(
    null,
  );
  const [orderDetail, setOrderDetail] =
    useState<RiderAssignedOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [riderLocation, setRiderLocation] = useState<LatLng | null>(null);
  const [routePoints, setRoutePoints] = useState<LatLng[]>([]);
  const [routeSummary, setRouteSummary] = useState<string>("");
  const [routeStatusMessage, setRouteStatusMessage] = useState<string>("");
  const [mapType, setMapType] = useState<"standard" | "satellite">("standard");

  const socketRef = useRef<WebSocket | null>(null);
  const locationWatchRef = useRef<Location.LocationSubscription | null>(null);
  const mapRef = useRef<MapView | null>(null);

  const pickupLocation = useMemo(
    () =>
      parseCoordinate(
        orderDetail?.sender_latitude ?? null,
        orderDetail?.sender_longitude ?? null,
      ),
    [orderDetail],
  );
  const deliveryLocation = useMemo(
    () =>
      parseCoordinate(
        orderDetail?.receiver_latitude ?? null,
        orderDetail?.receiver_longitude ?? null,
      ),
    [orderDetail],
  );

  const selectedOrder = useMemo(
    () =>
      orders.find((item) => item.order_number === selectedOrderNumber) || null,
    [orders, selectedOrderNumber],
  );

  const stopRealtimeTracking = async () => {
    if (locationWatchRef.current) {
      locationWatchRef.current.remove();
      locationWatchRef.current = null;
    }
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
  };

  const fetchDirections = async (origin: LatLng, destination: LatLng) => {
    try {
      const data = await riderService.getPickupRouteDirections(
        origin,
        destination,
      );

      if (data.status === "OK" && data.routes?.length) {
        const route = data.routes[0];
        const points = decodePolyline(route.overview_polyline?.points || "");
        setRoutePoints(points);
        setRouteStatusMessage("Google Directions route active");

        const leg = route.legs?.[0];
        if (leg?.distance?.text && leg?.duration?.text) {
          setRouteSummary(`${leg.distance.text} • ${leg.duration.text}`);
        } else {
          setRouteSummary("");
        }
      } else {
        setRoutePoints([origin, destination]);
        setRouteSummary("");
        const reason = data.error_message || data.status || "Unavailable";
        setRouteStatusMessage(
          `Directions unavailable (${reason}). Showing direct line to pickup.`,
        );
      }
    } catch {
      setRoutePoints([origin, destination]);
      setRouteSummary("");
      setRouteStatusMessage(
        "Unable to fetch Google route. Showing direct line to pickup.",
      );
    }
  };

  const startRealtimeTracking = async (orderNumber: string) => {
    await stopRealtimeTracking();

    const token = await storage.getAccessToken();
    if (!token) return;

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission required",
        "Location permission is needed for live rider tracking.",
      );
      return;
    }

    const socket = riderService.createOrderLocationSocket(orderNumber, token);
    socketRef.current = socket;

    const initialPosition = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    const initialPayload: RiderLocationUpdatePayload = {
      latitude: initialPosition.coords.latitude,
      longitude: initialPosition.coords.longitude,
      accuracy_meters: initialPosition.coords.accuracy ?? undefined,
      speed_kmh:
        typeof initialPosition.coords.speed === "number" &&
        initialPosition.coords.speed >= 0
          ? initialPosition.coords.speed * 3.6
          : undefined,
      heading_degrees:
        typeof initialPosition.coords.heading === "number" &&
        initialPosition.coords.heading >= 0
          ? initialPosition.coords.heading
          : undefined,
    };
    setRiderLocation({
      latitude: initialPayload.latitude,
      longitude: initialPayload.longitude,
    });

    socket.onmessage = (event) => {
      try {
        const payload: SocketMessage = JSON.parse(event.data);
        if (
          payload.type === "location.update" &&
          payload.latitude &&
          payload.longitude
        ) {
          const latitude = Number(payload.latitude);
          const longitude = Number(payload.longitude);
          if (!Number.isNaN(latitude) && !Number.isNaN(longitude)) {
            setRiderLocation({ latitude, longitude });
          }
        }
      } catch {
        // ignore malformed events
      }
    };

    locationWatchRef.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        distanceInterval: 10,
        timeInterval: 5000,
      },
      async (position) => {
        const payload: RiderLocationUpdatePayload = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy_meters: position.coords.accuracy ?? undefined,
          speed_kmh:
            typeof position.coords.speed === "number" &&
            position.coords.speed >= 0
              ? position.coords.speed * 3.6
              : undefined,
          heading_degrees:
            typeof position.coords.heading === "number" &&
            position.coords.heading >= 0
              ? position.coords.heading
              : undefined,
        };

        setRiderLocation({
          latitude: payload.latitude,
          longitude: payload.longitude,
        });

        if (socket.readyState === WebSocket.OPEN) {
          socket.send(
            JSON.stringify({
              action: "location.update",
              ...payload,
            }),
          );
        } else {
          await riderService.sendOrderLocationHttp(orderNumber, payload);
        }
      },
    );

    if (socket.readyState === WebSocket.OPEN) {
      socket.send(
        JSON.stringify({
          action: "location.update",
          ...initialPayload,
        }),
      );
    } else {
      await riderService.sendOrderLocationHttp(orderNumber, initialPayload);
    }
  };

  const loadOrders = useCallback(async () => {
    try {
      const response = await riderService.getAssignedOrders();
      if (response.IsSuccess && response.Result) {
        setOrders(response.Result);
        setSelectedOrderNumber((prev) => {
          if (prev || response.Result.length === 0) return prev;
          const requestedSelection = requestedOrderNumber
            ? response.Result.find(
                (item) => item.order_number === requestedOrderNumber,
              )
            : null;
          return (
            requestedSelection?.order_number || response.Result[0].order_number
          );
        });
      }
    } catch {
      Alert.alert("Error", "Failed to load assigned orders.");
    }
  }, [requestedOrderNumber]);

  const loadOrderDetail = useCallback(async (orderNumber: string) => {
    try {
      const response = await riderService.getAssignedOrderDetail(orderNumber);
      if (response.IsSuccess && response.Result) {
        setOrderDetail(response.Result);
      }
    } catch {
      Alert.alert("Error", "Failed to load order details.");
    }
  }, []);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    await loadOrders();
    setIsLoading(false);
    setRefreshing(false);
  }, [loadOrders]);

  useEffect(() => {
    loadAll();
    return () => {
      stopRealtimeTracking();
    };
  }, [loadAll]);

  useEffect(() => {
    if (!selectedOrderNumber) {
      setOrderDetail(null);
      return;
    }

    loadOrderDetail(selectedOrderNumber);
  }, [loadOrderDetail, selectedOrderNumber]);

  useEffect(() => {
    if (!requestedOrderNumber || orders.length === 0) return;
    if (selectedOrderNumber === requestedOrderNumber) return;

    const exists = orders.some(
      (item) => item.order_number === requestedOrderNumber,
    );
    if (exists) {
      setSelectedOrderNumber(requestedOrderNumber);
    }
  }, [requestedOrderNumber, orders, selectedOrderNumber]);

  useEffect(() => {
    const run = async () => {
      if (!orderDetail || !selectedOrderNumber) return;

      const currentStatus = orderDetail.order_status;
      if (ACTIVE_PICKUP_STATUSES.includes(currentStatus)) {
        await startRealtimeTracking(selectedOrderNumber);
      } else {
        await stopRealtimeTracking();
      }
    };

    run();
    // Status-driven tracking start/stop is intentionally controlled by selected order changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderDetail?.order_status, selectedOrderNumber]);

  useEffect(() => {
    if (!pickupLocation) {
      setRoutePoints([]);
      setRouteSummary("");
      setRouteStatusMessage("");
      return;
    }

    const origin = riderLocation || pickupLocation;
    const destination = pickupLocation;

    fetchDirections(origin, destination);
  }, [pickupLocation, riderLocation]);

  useEffect(() => {
    if (!mapRef.current || routePoints.length < 2) return;

    mapRef.current.fitToCoordinates(routePoints, {
      edgePadding: { top: 80, right: 40, bottom: 80, left: 40 },
      animated: true,
    });
  }, [routePoints]);

  const handleMarkPickedUp = async () => {
    if (!selectedOrderNumber) return;
    const response = await riderService.updateAssignedOrderStatus(
      selectedOrderNumber,
      {
        status: "picked_up",
        remarks: "Rider collected package from pickup point.",
        location_city: orderDetail?.sender_city,
      },
    );

    if (response.IsSuccess) {
      await loadOrderDetail(selectedOrderNumber);
      Alert.alert("Updated", "Order marked as picked up.");
    } else {
      Alert.alert("Update failed", "Could not update order status.");
    }
  };

  const handleRecenter = () => {
    if (!mapRef.current) return;

    if (routePoints.length > 1) {
      mapRef.current.fitToCoordinates(routePoints, {
        edgePadding: { top: 100, right: 56, bottom: 120, left: 56 },
        animated: true,
      });
      return;
    }

    const anchor = riderLocation || pickupLocation;
    if (!anchor) return;

    mapRef.current.animateToRegion(
      {
        latitude: anchor.latitude,
        longitude: anchor.longitude,
        latitudeDelta: 0.035,
        longitudeDelta: 0.035,
      },
      400,
    );
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.loadingText}>Loading pickup map...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.mapContainer}>
        {pickupLocation ? (
          <MapView
            ref={mapRef}
            provider={PROVIDER_GOOGLE}
            style={styles.map}
            mapType={mapType}
            initialRegion={{
              latitude: pickupLocation.latitude,
              longitude: pickupLocation.longitude,
              latitudeDelta: 0.08,
              longitudeDelta: 0.08,
            }}
          >
            <Marker
              coordinate={pickupLocation}
              title="Pickup"
              pinColor="orange"
            />
            {deliveryLocation && (
              <Marker
                coordinate={deliveryLocation}
                title="Delivery"
                pinColor="green"
              />
            )}
            {riderLocation && (
              <Marker coordinate={riderLocation} title="You" pinColor="blue" />
            )}
            {routePoints.length > 1 && (
              <Polyline
                coordinates={routePoints}
                strokeColor={Colors.primary}
                strokeWidth={5}
              />
            )}
          </MapView>
        ) : (
          <View style={styles.mapPlaceholderFull}>
            <Text style={styles.loadingText}>
              Pickup coordinates unavailable for this order.
            </Text>
          </View>
        )}
      </View>

      <View style={styles.mapControls}>
        <Pressable
          style={styles.controlButton}
          onPress={() =>
            setMapType((prev) =>
              prev === "standard" ? "satellite" : "standard",
            )
          }
        >
          <Layers3 size={18} color={Colors.primary} strokeWidth={2.1} />
          <Text style={styles.controlButtonText}>
            {mapType === "standard" ? "Satellite" : "Standard"}
          </Text>
        </Pressable>
        <Pressable style={styles.controlButton} onPress={handleRecenter}>
          <LocateFixed size={18} color={Colors.primary} strokeWidth={2.1} />
          <Text style={styles.controlButtonText}>Recenter</Text>
        </Pressable>
      </View>

      <View style={styles.topOverlayCard}>
        <View style={styles.topOverlayHeader}>
          <Text style={styles.sectionTitle}>Assigned Orders</Text>
          <TouchableOpacity
            style={styles.refreshChip}
            onPress={() => {
              setRefreshing(true);
              loadAll();
            }}
          >
            <Text style={styles.refreshChipText}>
              {refreshing ? "Refreshing..." : "Refresh"}
            </Text>
          </TouchableOpacity>
        </View>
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
        {selectedOrder && (
          <Text style={styles.metaText}>
            {selectedOrder.sender_address} → {selectedOrder.receiver_address}
          </Text>
        )}
      </View>

      <View style={styles.bottomOverlayCard}>
        <SectionHeader title="Live Pickup Navigation" />
        {orderDetail ? (
          <StatusBadge
            status={orderDetail.order_status}
            label={orderDetail.order_status.replace(/_/g, " ")}
            size="md"
          />
        ) : null}

        <View style={styles.routeLineInfo}>
          <Route size={16} color={Colors.primary} strokeWidth={2} />
          <Text style={styles.metaText}>
            Route to pickup using Google Directions API
          </Text>
        </View>
        {routeSummary ? (
          <Text style={styles.metaText}>Route: {routeSummary}</Text>
        ) : null}

        {routeStatusMessage ? (
          <Text style={styles.routeStatusText}>{routeStatusMessage}</Text>
        ) : null}

        {orderDetail?.order_status === "pickup_assigned" && (
          <Button title="Mark as Picked Up" onPress={handleMarkPickedUp} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  mapContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: FontSizes.md,
  },
  topOverlayCard: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  topOverlayHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.sm,
  },
  mapControls: {
    position: "absolute",
    right: Spacing.md,
    top: Spacing.xl * 2,
    gap: Spacing.sm,
  },
  controlButton: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.xs + 2,
    paddingHorizontal: Spacing.sm + 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  controlButtonText: {
    color: Colors.primary,
    fontSize: FontSizes.xs,
    fontWeight: "700",
  },
  refreshChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.secondary,
  },
  refreshChipText: {
    color: Colors.primary,
    fontSize: FontSizes.xs,
    fontWeight: "600",
  },
  bottomOverlayCard: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    marginTop: "auto",
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: FontSizes.lg,
    fontWeight: "700",
  },
  routeLineInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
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
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  mapPlaceholderFull: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.muted,
  },
  metaText: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
  },
  routeStatusText: {
    color: Colors.mutedForeground,
    fontSize: FontSizes.xs,
  },
});
