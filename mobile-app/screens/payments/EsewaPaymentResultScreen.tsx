/**
 * Payment Result Screen — eSewa success / failure
 */

import React, { useMemo } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  CheckCircle2,
  CircleAlert,
  Package,
  ReceiptText,
  TicketCheck,
} from 'lucide-react-native';
import { BorderRadius, Colors, FontSizes, Shadows, Spacing } from '@/constants/theme';

type PaymentStatus = 'success' | 'failed';

function getSingleParam(value: string | string[] | undefined): string | undefined {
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
    total_amount?: string | string[];
  }>();

  const status = useMemo<PaymentStatus>(() => {
    const v = getSingleParam(params.status);
    return v === 'success' ? 'success' : 'failed';
  }, [params.status]);

  const message = useMemo(
    () => getSingleParam(params.message) ?? 'Payment status is unavailable.',
    [params.message],
  );
  const transactionUuid = useMemo(() => getSingleParam(params.transaction_uuid), [params.transaction_uuid]);
  const orderNumber = useMemo(() => getSingleParam(params.order_number), [params.order_number]);
  const transactionCode = useMemo(() => getSingleParam(params.transaction_code), [params.transaction_code]);
  const totalAmount = useMemo(() => getSingleParam(params.total_amount), [params.total_amount]);

  const isSuccess = status === 'success';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>

        {/* Icon */}
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: isSuccess ? Colors.successBg : Colors.errorBg },
          ]}
        >
          {isSuccess ? (
            <CheckCircle2 size={52} color={Colors.success} strokeWidth={2} />
          ) : (
            <CircleAlert size={52} color={Colors.error} strokeWidth={2} />
          )}
        </View>

        {/* Title & message */}
        <Text style={[styles.title, { color: isSuccess ? Colors.success : Colors.error }]}>
          {isSuccess ? 'Payment Successful' : 'Payment Failed'}
        </Text>

        {totalAmount ? (
          <Text style={styles.amount}>NPR {totalAmount}</Text>
        ) : null}

        <Text style={styles.message}>{message}</Text>

        {/* Detail card */}
        <View style={styles.card}>
          <View style={[styles.statusRow, { backgroundColor: isSuccess ? Colors.successBg : Colors.errorBg }]}>
            {isSuccess ? (
              <CheckCircle2 size={16} color={Colors.success} strokeWidth={2.5} />
            ) : (
              <CircleAlert size={16} color={Colors.error} strokeWidth={2.5} />
            )}
            <Text style={[styles.statusText, { color: isSuccess ? Colors.success : Colors.error }]}>
              {isSuccess ? 'Payment verified & confirmed' : 'Payment could not be processed'}
            </Text>
          </View>

          {orderNumber ? (
            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <Package size={14} color={Colors.primary} strokeWidth={2} />
              </View>
              <Text style={styles.detailLabel}>Order</Text>
              <Text style={styles.detailValue}>{orderNumber}</Text>
            </View>
          ) : null}

          {transactionUuid ? (
            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <ReceiptText size={14} color={Colors.primary} strokeWidth={2} />
              </View>
              <Text style={styles.detailLabel}>Transaction ID</Text>
              <Text style={styles.detailValue} numberOfLines={1}>{transactionUuid}</Text>
            </View>
          ) : null}

          {transactionCode ? (
            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <TicketCheck size={14} color={Colors.primary} strokeWidth={2} />
              </View>
              <Text style={styles.detailLabel}>Code</Text>
              <Text style={styles.detailValue}>{transactionCode}</Text>
            </View>
          ) : null}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          {isSuccess && orderNumber ? (
            <Pressable
              style={[styles.btn, { backgroundColor: Colors.secondary }]}
              onPress={() =>
                router.replace({
                  pathname: '/(tabs)/track',
                  params: { orderNumber },
                } as any)
              }
            >
              <Text style={[styles.btnText, { color: Colors.primary }]}>Track Shipment</Text>
            </Pressable>
          ) : null}

          <Pressable
            style={[styles.btn, styles.btnPrimary]}
            onPress={() => router.replace('/(tabs)/shipments' as any)}
          >
            <Text style={[styles.btnText, { color: Colors.primaryForeground }]}>
              Back to Shipments
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconCircle: {
    width: 104,
    height: 104,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  title: {
    fontSize: FontSizes['2xl'],
    fontWeight: '800',
    textAlign: 'center',
  },
  amount: {
    fontSize: FontSizes['3xl'],
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
  },
  message: {
    fontSize: FontSizes.md,
    color: Colors.mutedForeground,
    textAlign: 'center',
    lineHeight: 22,
  },
  card: {
    width: '100%',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.sm,
    marginVertical: Spacing.xs,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  statusText: {
    fontSize: FontSizes.sm,
    fontWeight: '600',
    flex: 1,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  detailIcon: {
    width: 28,
    height: 28,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailLabel: {
    fontSize: FontSizes.sm,
    fontWeight: '600',
    color: Colors.text,
    width: 100,
  },
  detailValue: {
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
    flex: 1,
  },
  actions: {
    width: '100%',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  btn: {
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  btnPrimary: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  btnText: {
    fontSize: FontSizes.md,
    fontWeight: '700',
  },
});
