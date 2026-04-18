/**
 * Toast — professional bottom-sheet notification banner
 *
 * Design:
 *  - Floats above tab bar at bottom of screen (like modern mobile apps)
 *  - Dark glass card with colored left accent strip + icon badge
 *  - Animated progress bar that drains over the duration
 *  - Spring in from bottom, fade out upward
 *  - Swipe-to-dismiss gesture
 *  - Stacks new toasts by cancelling the previous one first
 *
 * Usage:
 *   const [toastRef, toast] = useToast();
 *   <Toast ref={toastRef} />
 *   toast.success('Saved!') / toast.error('Upload failed')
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
} from 'react-native';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
} from 'lucide-react-native';
import { BorderRadius, Colors, FontSizes, Spacing } from '@/constants/theme';

// ─── Types ────────────────────────────────────────────────────────────────────
export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  message: string;
  type?: ToastType;
  duration?: number;
}

export interface ToastRef {
  show: (opts: ToastMessage) => void;
}

// ─── Theme config per type ───────────────────────────────────────────────────
interface ToastConfig {
  accent: string;
  iconBg: string;
  Icon: React.ComponentType<any>;
  label: string;
}

function getConfig(type: ToastType): ToastConfig {
  switch (type) {
    case 'success':
      return {
        accent: '#22c55e',
        iconBg: 'rgba(34,197,94,0.15)',
        Icon: CheckCircle2,
        label: 'Success',
      };
    case 'error':
      return {
        accent: '#ef4444',
        iconBg: 'rgba(239,68,68,0.15)',
        Icon: AlertCircle,
        label: 'Error',
      };
    case 'warning':
      return {
        accent: '#f59e0b',
        iconBg: 'rgba(245,158,11,0.15)',
        Icon: AlertTriangle,
        label: 'Warning',
      };
    default:
      return {
        accent: Colors.primary,
        iconBg: 'rgba(245,124,32,0.15)',
        Icon: Info,
        label: 'Info',
      };
  }
}

// ─── Component ────────────────────────────────────────────────────────────────
const SLIDE_DISTANCE = 120; // px below screen edge to start from

export const Toast = forwardRef<ToastRef>((_, ref) => {
  const [visible, setVisible] = useState(false);
  const [current, setCurrent] = useState<ToastMessage>({ message: '', type: 'info' });

  // Animation values
  const translateY = useRef(new Animated.Value(SLIDE_DISTANCE)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const progressWidth = useRef(new Animated.Value(1)).current; // 1 → 0 (full → empty)

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const slideAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const currentDurationRef = useRef(3000);

  const stopAll = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    progressAnimRef.current?.stop();
    slideAnimRef.current?.stop();
  };

  const hide = useCallback(() => {
    stopAll();
    const out = Animated.parallel([
      Animated.timing(translateY, {
        toValue: SLIDE_DISTANCE,
        duration: 280,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]);
    slideAnimRef.current = out;
    out.start(({ finished }) => {
      if (finished) setVisible(false);
    });
  }, [translateY, opacity]);

  const show = useCallback(
    ({ message, type = 'info', duration = 3500 }: ToastMessage) => {
      stopAll();
      currentDurationRef.current = duration;
      setCurrent({ message, type });
      setVisible(true);

      // Reset values
      translateY.setValue(SLIDE_DISTANCE);
      opacity.setValue(0);
      progressWidth.setValue(1);

      // Slide in
      const inAnim = Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          tension: 68,
          friction: 11,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]);
      slideAnimRef.current = inAnim;
      inAnim.start();

      // Progress bar drain
      if (duration > 0) {
        const prog = Animated.timing(progressWidth, {
          toValue: 0,
          duration: duration - 300,
          delay: 150,
          easing: Easing.linear,
          useNativeDriver: false, // width animation can't use native driver
        });
        progressAnimRef.current = prog;
        prog.start();

        // Auto-hide
        timerRef.current = setTimeout(() => {
          hide();
        }, duration);
      }
    },
    [translateY, opacity, progressWidth, hide],
  );

  useImperativeHandle(ref, () => ({ show }), [show]);

  // ─── Swipe to dismiss ───────────────────────────────────────────────────────
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dy }) => dy > 8,
      onPanResponderMove: (_, { dy }) => {
        if (dy > 0) translateY.setValue(dy);
      },
      onPanResponderRelease: (_, { dy, vy }) => {
        if (dy > 40 || vy > 0.8) {
          hide();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            tension: 80,
            friction: 10,
          }).start();
        }
      },
    }),
  ).current;

  if (!visible) return null;

  const { accent, iconBg, Icon, label } = getConfig(current.type ?? 'info');

  return (
    <Animated.View
      style={[
        styles.container,
        { transform: [{ translateY }], opacity },
      ]}
      {...panResponder.panHandlers}
    >
      {/* Left accent bar */}
      <View style={[styles.accentBar, { backgroundColor: accent }]} />

      {/* Icon badge */}
      <View style={[styles.iconBadge, { backgroundColor: iconBg }]}>
        <Icon size={20} color={accent} strokeWidth={2.2} />
      </View>

      {/* Text content */}
      <View style={styles.textBlock}>
        <Text style={[styles.typeLabel, { color: accent }]}>{label}</Text>
        <Text style={styles.message} numberOfLines={3}>
          {current.message}
        </Text>
      </View>

      {/* Progress bar */}
      <View style={styles.progressTrack}>
        <Animated.View
          style={[
            styles.progressFill,
            {
              backgroundColor: accent,
              flex: progressWidth,
            },
          ]}
        />
      </View>
    </Animated.View>
  );
});

Toast.displayName = 'Toast';

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    bottom: 96, // sits above tab bar
    zIndex: 9999,
    backgroundColor: '#1a1a2e', // near-black card
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    paddingRight: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    flexDirection: 'column',
    // Shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 16,
  },
  // Row: accent | icon | text
  accentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    borderTopLeftRadius: BorderRadius.lg,
    borderBottomLeftRadius: BorderRadius.lg,
  },
  iconBadge: {
    position: 'absolute',
    left: 16,
    top: Spacing.md,
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    marginLeft: 60,
    paddingBottom: Spacing.sm,
    minHeight: 36,
    justifyContent: 'center',
  },
  typeLabel: {
    fontSize: FontSizes.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  message: {
    fontSize: FontSizes.sm,
    color: 'rgba(255,255,255,0.88)',
    fontWeight: '500',
    lineHeight: 20,
  },
  // Progress bar
  progressTrack: {
    height: 3,
    marginLeft: 60,
    marginRight: 0,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    flexDirection: 'row',
  },
  progressFill: {
    height: 3,
  },
});
