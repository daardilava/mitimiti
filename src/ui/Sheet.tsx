// The v3 bottom sheet (DESIGN_V3.md §6): scrim, top radius 26, grabber, rises in. One for every sheet in the app
// (date picker, delete confirmation, Escanear's choices), so they look and behave the same.
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '@/i18n';
import { Icon } from './Icon';
import { easeOut, motion, useReduceMotion } from './motion';
import { PressScale } from './Press';
import { radius, space, touch } from './tokens';
import { makeStyles, useTheme } from './theme';

interface SheetProps {
  visible: boolean;
  onClose: () => void;
  /** Shown as the sheet's header (19 / 700) and used as the dialog's name. */
  title?: string;
  /** The dialog's name when there is no visible title. */
  label?: string;
  /** The × in the header. On by default when there is a title; off for confirmations that have their own Cancelar. */
  closeButton?: boolean;
  /** Let long content scroll inside the sheet (up to 80 % of the screen). */
  scroll?: boolean;
  /** The page colour instead of white, for sheets of white option cards (V3-Nuevo's «¿Cómo se divide?»). */
  onBackground?: boolean;
  children: ReactNode;
}

export function BottomSheet({ visible, onClose, title, label, closeButton = !!title, scroll, onBackground, children }: SheetProps) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const [rise] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!visible) return;
    if (reduce) {
      rise.setValue(1);
      return;
    }
    rise.setValue(0);
    Animated.timing(rise, { toValue: 1, duration: motion.rise.ms, easing: easeOut, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [visible, reduce, rise]);

  const riseStyle = { opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [motion.rise.dy * 3, 0] }) }] };

  return (
    <Modal visible={visible} transparent animationType={reduce ? 'none' : 'fade'} onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable style={styles.scrim} accessibilityRole="button" accessibilityLabel={m.ui.close} onPress={onClose} />
        <Animated.View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space[5]) + space[3] }, scroll && styles.scrollable, onBackground && styles.onBackground, riseStyle]}
          accessibilityViewIsModal
          role="dialog"
          aria-label={title ?? label}
        >
          <View style={styles.grabber} aria-hidden />
          {(title || closeButton) && (
            <View style={styles.header}>
              {title ? (
                <Text style={[type.sheetTitle, { flex: 1 }]} accessibilityRole="header">
                  {title}
                </Text>
              ) : (
                <View style={{ flex: 1 }} />
              )}
              {closeButton && (
                <PressScale accessibilityRole="button" accessibilityLabel={m.ui.close} onPress={onClose} style={[styles.close, onBackground && { backgroundColor: color.surface }]}>
                  <Icon name="close" size={18} color={color.ink} />
                </PressScale>
              )}
            </View>
          )}
          {scroll ? <ScrollView contentContainerStyle={{ gap: space[2] }}>{children}</ScrollView> : children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  scrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: color.scrim, opacity: 0.45 },
  sheet: {
    gap: space[3],
    paddingHorizontal: space[5],
    paddingTop: 10,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: color.surface,
    shadowColor: color.scrim,
    shadowOpacity: 0.18,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -12 },
    elevation: 16,
  },
  scrollable: { maxHeight: '80%' },
  onBackground: { backgroundColor: color.background },
  grabber: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3, backgroundColor: color.fieldBorder },
  header: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: touch },
  close: { width: touch, height: touch, borderRadius: touch / 2, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center' },
}));
