import { Link, router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { PressScale } from './Press';
import { tabBarSpace, useInTabs } from './TabBar';
import { button, radius, space, touch } from './tokens';
import { useI18n } from '@/i18n';
import { makeStyles, useTheme } from './theme';

interface ScreenProps {
  title: string;
  /** Shows a back (or close) button in the header. */
  back?: 'back' | 'close';
  /** Onboarding layout: the header shows this label (e.g. "Paso 1 de 2") and the title moves into the content, large. */
  step?: string;
  /** Text under a large title. Implies the large-title layout. */
  lead?: string;
  /** Pinned under the scroll area, above the home indicator: the screen's main button. */
  footer?: ReactNode;
  /** Replaces the header's title text, e.g. Home's avatars and month. `title` still names the screen. */
  header?: ReactNode;
  /** One control at the right of the header (e.g. the avatar that opens Ajustes). */
  action?: ReactNode;
  children?: ReactNode;
}

export function Screen({ title, back, step, lead, footer, header, action, children }: ScreenProps) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const large = step !== undefined || lead !== undefined;
  const insets = useSafeAreaInsets();
  // Tab screens scroll their last card out from under the floating tab bar.
  const below = useInTabs() ? { paddingBottom: tabBarSpace(insets.bottom) } : null;
  return (
    <SafeAreaView style={styles.safe} edges={back || footer ? ['top', 'bottom'] : ['top']}>
      <View style={styles.header}>
        {back && (
          <PressScale accessibilityRole="button" accessibilityLabel={back === 'close' ? m.ui.close : m.ui.back} onPress={() => router.back()} style={styles.roundButton}>
            <Icon name={back} size={18} color={color.ink} />
          </PressScale>
        )}
        {header ? (
          <View style={{ flex: 1 }}>{header}</View>
        ) : large ? (
          <View style={{ flex: 1, alignItems: back ? 'center' : 'flex-start' }}>
            {step ? <Text style={[type.label, { color: color.textSecondary, fontSize: 15 }]}>{step}</Text> : null}
          </View>
        ) : (
          // Second-level screens centre a 17 px title between the back button and an action (or a spacer).
          <Text style={[back ? type.bar : type.screenTitle, styles.title, back && { textAlign: 'center' }]} accessibilityRole="header" numberOfLines={1}>
            {title}
          </Text>
        )}
        {action ?? (back ? <View style={styles.spacer} /> : null)}
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.content, below]} keyboardShouldPersistTaps="handled">
          {large && (
            <View style={{ gap: space[2], marginBottom: space[2] }}>
              <Text style={type.screenTitle} accessibilityRole="header">
                {title}
              </Text>
              {lead && <Text style={[type.body, { color: color.textSecondary, fontSize: 17, lineHeight: 26 }]}>{lead}</Text>}
            </View>
          )}
          {children}
        </ScrollView>
        {footer && <View style={styles.footer}>{footer}</View>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Stand-in while a screen's data loads, or when it failed or doesn't exist. */
export function Loading({ title, error, notFound }: { title: string; error?: Error | null; notFound?: boolean }) {
  const { color, type } = useTheme();
  const { m } = useI18n();
  const message = notFound ? m.ui.expenseGone : error ? m.ui.loadFailed : null;
  return (
    <Screen title={title} back="back">
      {message ? (
        <Text style={[type.body, { color: color.textSecondary, textAlign: 'center', marginTop: space[8] }]}>{message}</Text>
      ) : (
        <ActivityIndicator color={color.ink} style={{ marginTop: space[8] }} />
      )}
    </Screen>
  );
}

/** Body of a tab while its data loads, or a message and a retry button when it failed. */
export function Pending({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  return failed ? (
    <View style={{ gap: space[4], marginTop: space[8] }}>
      <Text style={[type.body, { color: color.textSecondary, textAlign: 'center' }]}>{m.ui.loadFailed}</Text>
      <NavButton label={m.ui.retry} kind="secondary" onPress={onRetry} />
    </View>
  ) : (
    <ActivityIndicator color={color.ink} style={{ marginTop: space[8] }} />
  );
}

/** Marks a screen that is routed but not built yet, and says which feature section builds it. */
export function Todo({ feature, children }: { feature: string; children: ReactNode }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.todo}>
      <Text style={type.label}>{m.ui.todo(feature)}</Text>
      <Text style={[type.body, { color: color.textSecondary }]}>{children}</Text>
    </View>
  );
}

interface NavButtonProps {
  href?: Href;
  label: string;
  /** V4: primary is forest green with a compact 16 px corner; secondary is a quiet outlined surface. Chips remain pills.
   * payment: recording a payment · inverse: light with dark text, for hero cards · danger: delete confirmation · brand: Welcome. */
  kind?: 'primary' | 'secondary' | 'outline' | 'payment' | 'inverse' | 'danger' | 'brand';
  onPress?: () => void;
  /** Greyed out and not pressable, e.g. until a form is complete. */
  disabled?: boolean;
  /** Shows a spinner instead of the label while a request runs. */
  loading?: boolean;
}

export function NavButton({ href, label, kind = 'primary', onPress, disabled, loading }: NavButtonProps) {
  const { color, type } = useTheme();
  const styles = useStyles();
  const inactive = disabled || loading;
  const textColor = kind === 'secondary' ? color.ink : kind === 'outline' ? color.onHero : kind === 'payment' ? color.onPositive : kind === 'inverse' ? color.hero : kind === 'danger' ? color.onDanger : kind === 'brand' ? color.onBrandCoral : color.onAction;
  const labelColor = disabled ? color.textTertiary : textColor;
  const pill = (
    // Link asChild rejects a style array on its child (it checks these props), so flatten here.
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={StyleSheet.flatten([styles.button, kind === 'secondary' && styles.buttonSecondary, kind === 'outline' && styles.buttonOutline, kind === 'payment' && styles.buttonPayment, kind === 'inverse' && styles.buttonInverse, kind === 'danger' && styles.buttonDanger, kind === 'brand' && styles.buttonBrand, disabled && styles.buttonDisabled])}
    >
      {loading ? (
        <ActivityIndicator color={labelColor} />
      ) : (
        <Text style={StyleSheet.flatten([kind === 'secondary' ? type.row : type.button, { color: labelColor }, kind === 'secondary' && styles.secondaryLabel])} numberOfLines={1}>
          {label}
        </Text>
      )}
    </PressScale>
  );
  return href && !inactive ? (
    <Link href={href} asChild>
      {pill}
    </Link>
  ) : (
    pill
  );
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.background },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[5] },
  roundButton: { width: touch, height: touch, borderRadius: touch / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  spacer: { width: touch, height: touch },
  title: { flex: 1 },
  content: { padding: space[5], gap: space[4] },
  todo: { gap: space[2], padding: space[4], borderRadius: radius.option, borderWidth: 1, borderStyle: 'dashed', borderColor: color.disabled },
  // V4 primary actions are architectural, not another capsule: a confident green slab with a restrained corner.
  button: { height: button.primary, borderRadius: 16, paddingHorizontal: space[5], backgroundColor: color.action, alignItems: 'center', justifyContent: 'center' },
  buttonSecondary: { height: button.secondary, borderRadius: 14, backgroundColor: color.surface, borderWidth: 1, borderColor: color.fieldBorder },
  secondaryLabel: { fontSize: 15 },
  buttonOutline: { borderRadius: 14, backgroundColor: 'transparent', borderWidth: 1, borderColor: color.heroLine },
  buttonPayment: { backgroundColor: color.positive },
  buttonInverse: { backgroundColor: color.onHero },
  buttonDanger: { height: button.danger, borderRadius: 14, backgroundColor: color.danger },
  buttonBrand: { borderRadius: 14, backgroundColor: color.brandCoral },
  buttonDisabled: { backgroundColor: color.surface2, borderColor: color.surface2 },
  // v3: the pinned button floats on the background, no rule above it.
  footer: { paddingHorizontal: space[5], paddingTop: space[3], paddingBottom: space[3], backgroundColor: color.background },
}));
