/**
 * Toast — lightweight animated feedback banner
 * Usage: const toast = useToast(); toast.show({ message: '...', type: 'success' });
 */

import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CheckCircle2, CircleAlert, Info, X, XCircle } from 'lucide-react-native';
import { BorderRadius, Colors, FontSizes, Shadows, Spacing } from '@/constants/theme';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  message: string;
  type?: ToastType;
  duration?: number;
}

export interface ToastRef {
  show: (opts: ToastMessage) => void;
}

const ICON_SIZE = 20;

function getConfig(type: ToastType) {
  switch (type) {
    case 'success':
      return { color: Colors.success, bg: Colors.successBg, Icon: CheckCircle2, border: Colors.success };
    case 'error':
      return { color: Colors.error, bg: Colors.errorBg, Icon: XCircle, border: Colors.error };
    case 'warning':
      return { color: Colors.warning, bg: Colors.warningBg, Icon: CircleAlert, border: Colors.warning };
    default:
      return { color: Colors.info, bg: Colors.infoBg, Icon: Info, border: Colors.info };
  }
}

export const Toast = forwardRef<ToastRef>((_, ref) => {
  const [visible, setVisible] = useState(false);
  const [current, setCurrent] = useState<ToastMessage>({ message: '', type: 'info' });
  const translateY = useRef(new Animated.Value(-80)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, { toValue: -80, duration: 250, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(() => setVisible(false));
  }, [translateY, opacity]);

  const show = useCallback(
    ({ message, type = 'info', duration = 3000 }: ToastMessage) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setCurrent({ message, type });
      setVisible(true);

      translateY.setValue(-80);
      opacity.setValue(0);

      Animated.parallel([
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }),
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();

      if (duration > 0) {
        timerRef.current = setTimeout(hide, duration);
      }
    },
    [translateY, opacity, hide],
  );

  useImperativeHandle(ref, () => ({ show }), [show]);

  if (!visible) return null;

  const { color, bg, Icon, border } = getConfig(current.type ?? 'info');

  return (
    <Animated.View
      style={[
        styles.container,
        { transform: [{ translateY }], opacity, backgroundColor: bg, borderColor: border },
      ]}
    >
      <View style={styles.row}>
        <Icon size={ICON_SIZE} color={color} strokeWidth={2.2} />
        <Text style={[styles.message, { color }]} numberOfLines={3}>
          {current.message}
        </Text>
        <TouchableOpacity onPress={hide} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <X size={16} color={color} strokeWidth={2.5} />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
});

Toast.displayName = 'Toast';

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 56,
    left: Spacing.md,
    right: Spacing.md,
    zIndex: 9999,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    ...Shadows.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  message: {
    flex: 1,
    fontSize: FontSizes.sm,
    fontWeight: '500',
    lineHeight: 20,
  },
});
