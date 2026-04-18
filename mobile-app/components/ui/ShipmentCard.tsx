/**
 * ShipmentCard — compact card for recent shipments list
 */

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowRight, MapPin } from 'lucide-react-native';
import { BorderRadius, Colors, FontSizes, Shadows, Spacing } from '@/constants/theme';
import { StatusBadge } from './StatusBadge';

interface ShipmentCardProps {
  trackingNumber: string;
  location: string;
  status: string;
  onPress?: () => void;
}

export const ShipmentCard = ({
  trackingNumber,
  location,
  status,
  onPress,
}: ShipmentCardProps) => {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.topRow}>
        <Text style={styles.tracking}>{trackingNumber}</Text>
        <StatusBadge status={status} />
      </View>

      <View style={styles.locationRow}>
        <MapPin size={14} color={Colors.mutedForeground} strokeWidth={2} />
        <Text style={styles.location} numberOfLines={1}>
          {location}
        </Text>
        <ArrowRight size={14} color={Colors.mutedForeground} strokeWidth={2} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadows.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  tracking: {
    fontSize: FontSizes.md,
    fontWeight: '700',
    color: Colors.text,
    flex: 1,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  location: {
    flex: 1,
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
  },
});
