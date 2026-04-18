/**
 * TrackingInput — search bar with scan button
 */

import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { QrCode, Search } from 'lucide-react-native';
import { BorderRadius, Colors, FontSizes, Spacing } from '@/constants/theme';

interface TrackingInputProps {
  onSubmit: (trackingCode: string) => void;
  onScan?: () => void;
  placeholder?: string;
  initialValue?: string;
}

export const TrackingInput = ({
  onSubmit,
  onScan,
  placeholder = 'Enter tracking number…',
  initialValue = '',
}: TrackingInputProps) => {
  const [value, setValue] = useState(initialValue);

  const handleSubmit = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.inputRow}>
        <Search size={18} color={Colors.mutedForeground} strokeWidth={2} style={styles.searchIcon} />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={setValue}
          placeholder={placeholder}
          placeholderTextColor={Colors.mutedForeground}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={handleSubmit}
        />
        {onScan ? (
          <TouchableOpacity style={styles.scanButton} onPress={onScan} activeOpacity={0.8}>
            <QrCode size={18} color={Colors.mutedForeground} strokeWidth={2} />
          </TouchableOpacity>
        ) : null}
      </View>

      <TouchableOpacity style={styles.trackButton} onPress={handleSubmit} activeOpacity={0.85}>
        <Text style={styles.trackButtonText}>Track</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.sm,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.sm,
  },
  searchIcon: {
    marginRight: 4,
  },
  input: {
    flex: 1,
    paddingVertical: Spacing.sm + 4,
    fontSize: FontSizes.md,
    color: Colors.text,
  },
  scanButton: {
    padding: Spacing.xs,
  },
  trackButton: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.sm + 4,
    alignItems: 'center',
  },
  trackButtonText: {
    color: Colors.primaryForeground,
    fontSize: FontSizes.md,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
