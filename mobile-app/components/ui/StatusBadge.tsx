/**
 * StatusBadge — reusable pill badge for shipment/payment status
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, BorderRadius, FontSizes, Spacing } from '@/constants/theme';

type Status = string;

function getStatusStyle(status: Status): { text: string; bg: string } {
  const s = status.toLowerCase();

  if (s === 'accepted' || s === 'paid' || s === 'success' || s === 'delivered') {
    return { text: Colors.success, bg: Colors.successBg };
  }
  if (s === 'rejected' || s === 'expired' || s === 'failed' || s === 'cancelled') {
    return { text: Colors.error, bg: Colors.errorBg };
  }
  if (s === 'in transit' || s === 'in_transit' || s === 'processing') {
    return { text: Colors.info, bg: Colors.infoBg };
  }
  if (s === 'pending' || s === 'awaiting') {
    return { text: Colors.warning, bg: Colors.warningBg };
  }

  // default — orange (primary)
  return { text: Colors.primary, bg: Colors.primaryLight };
}

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const { text, bg } = getStatusStyle(status);

  return (
    <View style={[styles.badge, { backgroundColor: bg }, size === 'md' && styles.badgeMd]}>
      <Text style={[styles.text, { color: text }, size === 'md' && styles.textMd]}>
        {status}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    alignSelf: 'flex-start',
  },
  badgeMd: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  text: {
    fontSize: FontSizes.xs,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  textMd: {
    fontSize: FontSizes.sm,
  },
});
