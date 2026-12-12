// v3: "‹ Octubre 2026 ›" with round arrow buttons and a line under the title. Used by Movimientos and Resumen.
// With onTitlePress the title becomes a button (Movimientos opens its calendar there).
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from './Icon';
import { font, radius, touch } from './tokens';
import { useI18n } from '@/i18n';
import { makeStyles, useTheme } from './theme';

interface Props {
  title: string;
  subtitle?: string;
  onPrevious: () => void;
  onNext: () => void;
  /** No periods after the current one. */
  nextDisabled?: boolean;
  /** No going further back (the Free plan's limit). */
  previousDisabled?: boolean;
  onTitlePress?: () => void;
  /** Screen-reader hint for the title button: "Cambiar fecha". */
  titleHint?: string;
}

export function PeriodNav({ title, subtitle, onPrevious, onNext, nextDisabled, previousDisabled, onTitlePress, titleHint }: Props) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.card}>
      <Arrow icon="back" label={m.ui.previous} disabled={previousDisabled} onPress={onPrevious} />
      <Pressable
        disabled={!onTitlePress}
        onPress={onTitlePress}
        accessibilityRole={onTitlePress ? 'button' : undefined}
        accessibilityHint={onTitlePress ? titleHint : undefined}
        style={({ pressed }) => [styles.title, pressed && { backgroundColor: color.neutralTint }]}
        accessibilityLiveRegion="polite"
      >
        <View style={styles.titleLine}>
          <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 16 }]}>{title}</Text>
          {onTitlePress && <Icon name="calendar" size={16} color={color.ink} />}
        </View>
        {subtitle && <Text style={[type.meta, styles.tabular, { color: color.textSecondary }]}>{subtitle}</Text>}
      </Pressable>
      <Arrow icon="forward" label={m.ui.next} disabled={nextDisabled} onPress={onNext} />
    </View>
  );
}

function Arrow({ icon, label, onPress, disabled }: { icon: 'back' | 'forward'; label: string; onPress: () => void; disabled?: boolean }) {
  const { color } = useTheme();
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[styles.arrow, disabled && { opacity: 0.45 }]}>
      <Icon name={icon} size={20} color={disabled ? color.iconOff : color.ink} />
    </Pressable>
  );
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  arrow: { width: touch, height: touch, borderRadius: touch / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, minHeight: touch, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tabular: { fontVariant: ['tabular-nums'] },
}));
