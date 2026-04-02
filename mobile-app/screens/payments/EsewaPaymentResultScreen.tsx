import React, { useMemo } from "react";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  CheckCircle2,
  CircleAlert,
  ReceiptText,
  TicketCheck,
} from "lucide-react-native";

import { BorderRadius, Colors, FontSizes, Spacing } from "@/constants/theme";

type PaymentStatus = "success" | "failed";

function getSingleParam(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default function EsewaPaymentResultScreen() {
  const params = useLocalSearchParams<{
    status?: string | string[];
    message?: string | string[];
    transaction_uuid?: string | string[];
    order_number?: string | string[];
    transaction_code?: string | string[];
  }>();

  const status = useMemo(() => {
    const value = getSingleParam(params.status);
    return value === "success" || value === "failed" ? value : "failed";
  }, [params.status]);

  const message = useMemo(
    () => getSingleParam(params.message) ?? "Payment status is unavailable.",
    [params.message],
  );

  const transactionUuid = useMemo(
    () => getSingleParam(params.transaction_uuid),
    [params.transaction_uuid],
  );

  const orderNumber = useMemo(
    () => getSingleParam(params.order_number),
    [params.order_number],
  );

  const transactionCode = useMemo(
    () => getSingleParam(params.transaction_code),
    [params.transaction_code],
  );

  const isSuccess = status === "success";

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: Colors.background }]}
    >
      <View style={styles.content}>
        <View
          style={[
            styles.iconWrap,
            {
              backgroundColor: isSuccess
                ? "rgba(34, 197, 94, 0.12)"
                : "rgba(239, 68, 68, 0.12)",
            },
          ]}
        >
          {isSuccess ? (
            <CheckCircle2 size={44} color="#22c55e" strokeWidth={2.2} />
          ) : (
            <CircleAlert size={44} color="#ef4444" strokeWidth={2.2} />
          )}
        </View>

        <Text style={[styles.title, { color: Colors.text }]}>
          {isSuccess ? "Payment successful" : "Payment failed"}
        </Text>

        <Text style={[styles.message, { color: Colors.mutedForeground }]}>
          {message}
        </Text>

        <View style={[styles.card, { borderColor: Colors.border }]}>
          <View style={styles.row}>
            <TicketCheck size={18} color={Colors.primary} strokeWidth={2} />
            <Text style={[styles.label, { color: Colors.text }]}>Status</Text>
            <Text
              style={[
                styles.value,
                { color: isSuccess ? "#22c55e" : "#ef4444" },
              ]}
            >
              {isSuccess ? "Success" : "Failed"}
            </Text>
          </View>

          {orderNumber ? (
            <View style={styles.row}>
              <ReceiptText size={18} color={Colors.primary} strokeWidth={2} />
              <Text style={[styles.label, { color: Colors.text }]}>Order</Text>
              <Text style={[styles.value, { color: Colors.text }]}>
                {orderNumber}
              </Text>
            </View>
          ) : null}

          {transactionUuid ? (
            <View style={styles.row}>
              <ReceiptText size={18} color={Colors.primary} strokeWidth={2} />
              <Text style={[styles.label, { color: Colors.text }]}>Txn ID</Text>
              <Text style={[styles.value, { color: Colors.text }]}>
                {transactionUuid}
              </Text>
            </View>
          ) : null}

          {transactionCode ? (
            <View style={styles.row}>
              <ReceiptText size={18} color={Colors.primary} strokeWidth={2} />
              <Text style={[styles.label, { color: Colors.text }]}>Code</Text>
              <Text style={[styles.value, { color: Colors.text }]}>
                {transactionCode}
              </Text>
            </View>
          ) : null}
        </View>

        <Pressable
          style={[styles.primaryButton, { backgroundColor: Colors.primary }]}
          onPress={() => router.replace("/(tabs)/shipments" as any)}
        >
          <Text
            style={[
              styles.primaryButtonText,
              { color: Colors.primaryForeground },
            ]}
          >
            Back to shipments
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
    justifyContent: "center",
    gap: Spacing.lg,
  },
  iconWrap: {
    width: 88,
    height: 88,
    alignSelf: "center",
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: FontSizes.xl,
    fontWeight: "800",
    textAlign: "center",
  },
  message: {
    fontSize: FontSizes.md,
    textAlign: "center",
    lineHeight: 22,
  },
  card: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  label: {
    fontSize: FontSizes.sm,
    fontWeight: "700",
    width: 70,
  },
  value: {
    flex: 1,
    fontSize: FontSizes.sm,
  },
  primaryButton: {
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  primaryButtonText: {
    fontSize: FontSizes.md,
    fontWeight: "700",
  },
});
