import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Search, MapPin, Clock3 } from "lucide-react-native";
import { useLocalSearchParams } from "expo-router";
import { TrackingInput } from "@/components/ui/TrackingInput";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";
import { dateTimeService } from "@/services/date-time.service";
import { orderTrackingService } from "@/services/order-tracking.service";
import { PublicOrderTrackingEvent } from "@/types/order-tracking";

function getErrorMessage(error: unknown, fallback: string): string {
  if (!error) return fallback;

  if (Array.isArray(error)) {
    return error.join(", ");
  }

  if (typeof error === "string") {
    return error;
  }

  if (typeof error === "object") {
    const values = Object.values(error as Record<string, unknown>).flatMap(
      (value) => (Array.isArray(value) ? value : [value]),
    );
    const merged = values
      .map((value) => String(value))
      .filter(Boolean)
      .join(", ");
    return merged || fallback;
  }

  return fallback;
}

function normalizeOrderNumber(input: string): string {
  return input.trim().toUpperCase();
}

export default function TrackScreen() {
  const params = useLocalSearchParams<{ orderNumber?: string }>();
  const [queryOrderNumber, setQueryOrderNumber] = useState<string>("");
  const [events, setEvents] = useState<PublicOrderTrackingEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleTrackingSubmit = useCallback(async (trackingCode: string) => {
    const orderNumber = normalizeOrderNumber(trackingCode);
    if (!orderNumber) return;

    setIsLoading(true);
    setErrorMessage(null);
    setEvents([]);
    setQueryOrderNumber(orderNumber);

    const response = await orderTrackingService.getPublicTracking(orderNumber);

    setIsLoading(false);

    if (response.IsSuccess && Array.isArray(response.Result)) {
      setEvents(response.Result);
      if (response.Result.length === 0) {
        setErrorMessage("No tracking updates found for this order.");
      }
      return;
    }

    setErrorMessage(
      getErrorMessage(
        response.ErrorMessage,
        "Unable to fetch tracking details. Please try again.",
      ),
    );
  }, []);

  useEffect(() => {
    const routeOrderNumber =
      typeof params.orderNumber === "string"
        ? normalizeOrderNumber(params.orderNumber)
        : "";

    if (!routeOrderNumber) return;
    if (routeOrderNumber === queryOrderNumber && events.length > 0) return;

    void handleTrackingSubmit(routeOrderNumber);
  }, [
    params.orderNumber,
    handleTrackingSubmit,
    queryOrderNumber,
    events.length,
  ]);

  const handleScanCode = () => {
    setErrorMessage("Scan feature is not available yet. Enter order number.");
  };

  const latestEvent = events[0] ?? null;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: Colors.background }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View
        style={[
          styles.inputSection,
          { backgroundColor: Colors.card, borderColor: Colors.border },
        ]}
      >
        <TrackingInput
          onSubmit={handleTrackingSubmit}
          onScan={handleScanCode}
        />
      </View>

      {isLoading ? (
        <View style={styles.centerWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={[styles.loadingText, { color: Colors.mutedForeground }]}>
            Fetching tracking details...
          </Text>
        </View>
      ) : null}

      {!isLoading && errorMessage ? (
        <View
          style={[
            styles.feedbackCard,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <Text style={[styles.feedbackTitle, { color: Colors.destructive }]}>
            Tracking unavailable
          </Text>
          <Text
            style={[styles.feedbackText, { color: Colors.mutedForeground }]}
          >
            {errorMessage}
          </Text>
        </View>
      ) : null}

      {!isLoading && latestEvent ? (
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View style={styles.summaryHead}>
            <Search size={18} color={Colors.primary} strokeWidth={2} />
            <Text style={[styles.summaryTitle, { color: Colors.text }]}>
              Order {queryOrderNumber}
            </Text>
          </View>

          <Text style={[styles.latestStatus, { color: Colors.primary }]}>
            {latestEvent.status}
          </Text>

          <View style={styles.summaryRow}>
            <MapPin size={16} color={Colors.mutedForeground} strokeWidth={2} />
            <Text
              style={[styles.summaryText, { color: Colors.mutedForeground }]}
            >
              {latestEvent.location_city}
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <Clock3 size={16} color={Colors.mutedForeground} strokeWidth={2} />
            <Text
              style={[styles.summaryText, { color: Colors.mutedForeground }]}
            >
              {dateTimeService.formatDateTime(latestEvent.created_at)}
            </Text>
          </View>
        </View>
      ) : null}

      {!isLoading && events.length > 0 ? (
        <View
          style={[
            styles.timelineCard,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <Text style={[styles.timelineTitle, { color: Colors.text }]}>
            Tracking Timeline
          </Text>

          {events.map((event, index) => {
            const isLast = index === events.length - 1;
            return (
              <View
                key={`${event.created_at}-${index}`}
                style={styles.timelineItem}
              >
                <View style={styles.timelineMarkerWrap}>
                  <View
                    style={[
                      styles.timelineMarker,
                      {
                        backgroundColor:
                          index === 0 ? Colors.primary : Colors.mutedForeground,
                      },
                    ]}
                  />
                  {!isLast ? (
                    <View
                      style={[
                        styles.timelineLine,
                        { backgroundColor: Colors.border },
                      ]}
                    />
                  ) : null}
                </View>

                <View style={styles.timelineContent}>
                  <Text style={[styles.eventStatus, { color: Colors.text }]}>
                    {event.status}
                  </Text>
                  <Text
                    style={[
                      styles.eventMeta,
                      { color: Colors.mutedForeground },
                    ]}
                  >
                    {event.location_city} •{" "}
                    {dateTimeService.formatDateTime(event.created_at)}
                  </Text>
                  <Text
                    style={[
                      styles.eventRemarks,
                      { color: Colors.mutedForeground },
                    ]}
                  >
                    {event.remarks}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  inputSection: {
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
  },
  centerWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl,
    gap: Spacing.sm,
  },
  loadingText: {
    fontSize: FontSizes.sm,
  },
  feedbackCard: {
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    gap: Spacing.xs,
  },
  feedbackTitle: {
    fontSize: FontSizes.md,
    fontWeight: "600",
  },
  feedbackText: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
  },
  summaryCard: {
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  summaryHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  summaryTitle: {
    fontSize: FontSizes.md,
    fontWeight: "600",
  },
  latestStatus: {
    fontSize: FontSizes.lg,
    fontWeight: "700",
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  summaryText: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
  },
  timelineCard: {
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
  },
  timelineTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "700",
    marginBottom: Spacing.md,
  },
  timelineItem: {
    flexDirection: "row",
    gap: Spacing.sm,
    minHeight: 72,
  },
  timelineMarkerWrap: {
    width: 16,
    alignItems: "center",
  },
  timelineMarker: {
    width: 10,
    height: 10,
    borderRadius: BorderRadius.full,
    marginTop: 6,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginTop: 4,
    marginBottom: 2,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: Spacing.md,
  },
  eventStatus: {
    fontSize: FontSizes.md,
    fontWeight: "600",
  },
  eventMeta: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  eventRemarks: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
    marginTop: Spacing.xs,
  },
});
