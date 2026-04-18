/**
 * Toast — professional top notification banner
 */

import React, {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  View,
  Easing,
  Platform,
} from 'react-native';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
} from 'lucide-react-native';
import { BorderRadius, Colors, FontSizes, Shadows, Spacing } from '@/constants/theme';
import Constants from 'expo-constants';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  message: string;
  type?: ToastType;
  duration?: number;
}

export interface ToastRef {
  show: (opts: ToastMessage) => void;
}

interface ToastConfig {
  color: string;
  Icon: React.ComponentType<any>;
}

function getConfig(type: ToastType): ToastConfig {
  switch (type) {
    case 'success':
      return { color: Colors.success, Icon: CheckCircle2 };
    case 'error':
      return { color: Colors.error, Icon: AlertCircle };
    case 'warning':
      return { color: Colors.warning, Icon: AlertTriangle };
    default:
      return { color: Colors.primary, Icon: Info };
  }
}

const STATUS_BAR_HEIGHT = Constants.statusBarHeight || 44;
const START_Y = -100;

export const Toast = forwardRef<ToastRef>((_, ref) => {
  const [visible, setVisible] = useState(false);
  const [current, setCurrent] = useState<ToastMessage>({ message: '', type: 'info' });

  const translateY = useRef(new Animated.Value(START_Y)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: START_Y,
        duration: 250,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) setVisible(false);
    });
  }, [translateY, opacity]);

  const show = useCallback(
    ({ message, type = 'info', duration = 3000 }: ToastMessage) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      
      setCurrent({ message, type });
      setVisible(true);

      translateY.setValue(START_Y);
      opacity.setValue(0);

      Animated.parallel([
        Animated.spring(translateY, {
          toValue: STATUS_BAR_HEIGHT + Spacing.sm,
          tension: 80,
          friction: 12,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      if (duration > 0) {
        timerRef.current = setTimeout(() => {
          hide();
        }, duration);
      }
    },
    [translateY, opacity, hide],
  );

  useImperativeHandle(ref, () => ({ show }), [show]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dy }) => dy < -8,
      onPanResponderMove: (_, { dy }) => {
        if (dy < 0) translateY.setValue(STATUS_BAR_HEIGHT + Spacing.sm + dy);
      },
      onPanResponderRelease: (_, { dy, vy }) => {
        if (dy < -30 || vy < -0.8) {
          hide();
        } else {
          Animated.spring(translateY, {
            toValue: STATUS_BAR_HEIGHT + Spacing.sm,
            useNativeDriver: true,
            tension: 80,
            friction: 10,
          }).start();
        }
      },
    }),
  ).current;

  if (!visible) return null;

  const { color, Icon } = getConfig(current.type ?? 'info');

  return (
    <Animated.View
      style={[
        styles.container,
        { transform: [{ translateY }], opacity },
      ]}
      {...panResponder.panHandlers}
    >
      <View style={styles.content}>
        <View style={styles.iconWrap}>
          <Icon size={20} color={color} strokeWidth={2.5} />
        </View>
        <Text style={styles.message} numberOfLines={2}>
          {current.message}
        </Text>
      </View>
    </Animated.View>
  );
});

Toast.displayName = 'Toast';

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    zIndex: 9999,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.full,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.md,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    flex: 1,
    fontSize: FontSizes.sm,
    color: Colors.text,
    fontWeight: '600',
    lineHeight: 20,
  },
});
