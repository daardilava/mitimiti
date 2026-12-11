// A short message at the bottom of the screen, with up to two actions: "Gasto agregado · Deshacer · Editar" after
// Escanear adds an expense. One at a time; a new one replaces the old. Mounted once in src/app/_layout.tsx.
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { useI18n } from '@/i18n';
import { Icon } from './Icon';
import { easeOut, motion, useReduceMotion } from './motion';
import { font, radius, space, touch } from './tokens';
import { makeStyles, useTheme } from './theme';

interface ToastAction {
  label: string;
  onPress: () => void;
}

interface Toast {
  id: number;
  message: string;
  actions: ToastAction[];
}

const useToastStore = create<{ toast: Toast | null }>(() => ({ toast: null }));

/** Long enough to read it and reach Deshacer, and to read an error. (v3 suggests 2.8 s for plain confirmations; kept at
 * 6 s so no message gets shorter than today. The × closes it sooner.) */
const VISIBLE_MS = 6_000;

export function showToast(message: string, actions: ToastAction[] = []) {
  useToastStore.setState({ toast: { id: Date.now(), message, actions } });
  AccessibilityInfo.announceForAccessibility(message);
}

export function hideToast() {
  useToastStore.setState({ toast: null });
}

export function ToastHost() {
  const toast = useToastStore((s) => s.toast);
  const insets = useSafeAreaInsets();
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const [rise] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      if (useToastStore.getState().toast?.id === toast.id) hideToast();
    }, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  // rise: up 14 px and fade in (still with Reduce Motion).
  useEffect(() => {
    if (!toast) return;
    if (reduce) {
      rise.setValue(1);
      return;
    }
    rise.setValue(0);
    Animated.timing(rise, { toValue: 1, duration: motion.rise.ms, easing: easeOut, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [toast, reduce, rise]);

  if (!toast) return null;
  const riseStyle = { opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [motion.rise.dy, 0] }) }] };
  return (
    // Above the tab bar (80 pt) on the main screens; the box itself never blocks touches outside it.
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 92 }]}>
      <Animated.View style={[styles.toast, riseStyle]} accessibilityLiveRegion="polite">
        <View style={styles.top}>
          <Text style={[type.row, styles.message]}>{toast.message}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={m.ui.close} onPress={hideToast} style={styles.close}>
            <Icon name="close" size={18} color={color.onHero} />
          </Pressable>
        </View>
        {toast.actions.length > 0 && (
          <View style={styles.actions}>
            {toast.actions.map((a) => (
              <Pressable
                key={a.label}
                accessibilityRole="button"
                accessibilityLabel={a.label}
                onPress={() => {
                  hideToast();
                  a.onPress();
                }}
                style={styles.action}
              >
                <Text style={[type.row, styles.actionText]}>{a.label}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  wrap: { position: 'absolute', left: space[4], right: space[4] },
  // v3: the hero pair, floating (0 12 30 rgba(18,18,18,.28)).
  toast: {
    borderRadius: radius.notice,
    backgroundColor: color.hero,
    paddingLeft: space[4],
    paddingRight: space[1],
    paddingVertical: space[1],
    gap: space[1],
    shadowColor: color.scrim,
    shadowOpacity: 0.28,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  top: { flexDirection: 'row', alignItems: 'flex-start' },
  message: { flex: 1, color: color.onHero, fontSize: 15, paddingTop: space[3], paddingBottom: space[2], paddingRight: space[2] },
  close: { width: touch, height: touch, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end' },
  action: { minHeight: touch, minWidth: touch, paddingHorizontal: space[3], alignItems: 'center', justifyContent: 'center' },
  actionText: { color: color.onHero, fontFamily: font.bodyBold, textDecorationLine: 'underline' },
}));
