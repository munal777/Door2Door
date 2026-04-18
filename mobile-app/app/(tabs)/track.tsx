import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { MapPin, Clock3, Search, Package } from "lucide-react-native";
import { useLocalSearchParams } from "expo-router";
import { TrackingInput } from "@/components/ui/TrackingInput";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  Colors,
  Spacing,
  FontSizes,
  BorderRadius,
  Shadows,
} from "@/constants/theme";
import { dateTimeService } from "@/services/date-time.service";
import { orderTrackingService } from "@/services/order-tracking.service";
import { PublicOrderTrackingEvent } from "@/types/order-tracking";

function getErrorMessage(error: unknown, fallback: string): string {
  if (!error) return fallback;
  if (Array.isArray(error)) return error.join(", ");
  if (typeof error === "string") return error;
  if (typeof error === "object") {
    const vals = Object.values(error as Record<string, unknown>)
      .flatMap((v) => (Array.isArray(v) ? v : [v]))
      .map(String)
      .filter(Boolean)
      .join(", ");
    return vals || fallback;
  }
  return fallback;
}

function normalizeOrderNumber(input: string): string {
  return input.trim().toUpperCase();
}

export default function TrackScreen() {
  const params = useLocalSearchParams<{ orderNumber?: string }>();
  const [queryOrderNumber, setQueryOrderNumber] = useState("");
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

  const latestEvent = events[0] ?? null;
  const hasSearched = Boolean(queryOrderNumber);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Search input */}
      <View style={styles.inputCard}>
        <Text style={styles.inputCardLabel}>Enter your tracking number</Text>
        <TrackingInput onSubmit={handleTrackingSubmit} />
      </View>

      {/* Loading */}
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching tracking details…</Text>
        </View>
      ) : null}

      {/* Error */}
      {!isLoading && errorMessage ? (
        <View style={[styles.feedbackCard, { borderLeftColor: Colors.error }]}>
          <Text style={styles.feedbackTitle}>Tracking unavailable</Text>
          <Text style={styles.feedbackText}>{errorMessage}</Text>
        </View>
      ) : null}

      {/* Summary card */}
      {!isLoading && latestEvent ? (
        <View style={styles.summaryCard}>
          <View style={styles.summaryTopRow}>
            <View style={styles.summaryLeft}>
              <Search size={16} color={Colors.primary} strokeWidth={2} />
              <Text style={styles.summaryOrderNum}>
                Order {queryOrderNumber}
              </Text>
            </View>
            <StatusBadge status={latestEvent.status} size="md" />
          </View>

          <View style={styles.summaryMetaRow}>
            <MapPin size={14} color={Colors.mutedForeground} strokeWidth={2} />
            <Text style={styles.summaryMeta}>{latestEvent.location_city}</Text>
          </View>

          <View style={styles.summaryMetaRow}>
            <Clock3 size={14} color={Colors.mutedForeground} strokeWidth={2} />
            <Text style={styles.summaryMeta}>
              {dateTimeService.formatDateTime(latestEvent.created_at)}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Timeline */}
      {!isLoading && events.length > 0 ? (
        <View style={styles.timelineCard}>
          <Text style={styles.timelineTitle}>Tracking History</Text>
          {events.map((event, index) => {
            const isFirst = index === 0;
            const isLast = index === events.length - 1;
            return (
              <View
                key={`${event.created_at}-${index}`}
                style={styles.timelineItem}
              >
                <View style={styles.timelineRail}>
                  <View
                    style={[
                      styles.timelineDot,
                      isFirst
                        ? styles.timelineDotActive
                        : styles.timelineDotInactive,
                    ]}
                  >
                    {isFirst ? <View style={styles.timelineDotInner} /> : null}
                  </View>
                  {!isLast ? <View style={styles.timelineConnector} /> : null}
                </View>

                <View
                  style={[
                    styles.timelineBody,
                    isLast && styles.timelineBodyLast,
                  ]}
                >
                  <Text
                    style={[
                      styles.eventStatus,
                      isFirst && styles.eventStatusActive,
                    ]}
                  >
                    {event.status}
                  </Text>
                  <Text style={styles.eventMeta}>
                    {event.location_city} ·{" "}
                    {dateTimeService.formatDateTime(event.created_at)}
                  </Text>
                  {event.remarks ? (
                    <Text style={styles.eventRemarks}>{event.remarks}</Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {/* Idle state — nothing searched */}
      {!hasSearched && !isLoading ? (
        <EmptyState
          Icon={Package}
          title="Track your shipment"
          subtitle="Enter an order or tracking number above to see real-time updates."
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.muted,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  inputCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadows.sm,
  },
  inputCardLabel: {
    fontSize: FontSizes.sm,
    fontWeight: "600",
    color: Colors.mutedForeground,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl,
    gap: Spacing.sm,
  },
  loadingText: {
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
  },
  feedbackCard: {
    backgroundColor: Colors.errorBg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.error,
    borderLeftWidth: 4,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  feedbackTitle: {
    fontSize: FontSizes.md,
    fontWeight: "700",
    color: Colors.error,
  },
  feedbackText: {
    fontSize: FontSizes.sm,
    color: Colors.error,
    lineHeight: 20,
    opacity: 0.85,
  },
  summaryCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadows.sm,
  },
  summaryTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  summaryLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    flex: 1,
  },
  summaryOrderNum: {
    fontSize: FontSizes.md,
    fontWeight: "700",
    color: Colors.text,
    flex: 1,
  },
  summaryMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  summaryMeta: {
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
  },
  timelineCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  timelineTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  timelineItem: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  timelineRail: {
    width: 20,
    alignItems: "center",
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: BorderRadius.full,
    marginTop: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineDotActive: {
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.primaryLight,
  },
  timelineDotInactive: {
    backgroundColor: Colors.border,
  },
  timelineDotInner: {
    width: 6,
    height: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryForeground,
  },
  timelineConnector: {
    width: 2,
    flex: 1,
    backgroundColor: Colors.border,
    marginVertical: 2,
  },
  timelineBody: {
    flex: 1,
    paddingBottom: Spacing.md,
    gap: 3,
  },
  timelineBodyLast: {
    paddingBottom: 0,
  },
  eventStatus: {
    fontSize: FontSizes.md,
    fontWeight: "600",
    color: Colors.text,
  },
  eventStatusActive: {
    color: Colors.primary,
    fontWeight: "700",
  },
  eventMeta: {
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
  },
  eventRemarks: {
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
    lineHeight: 18,
    fontStyle: "italic",
  },
});
