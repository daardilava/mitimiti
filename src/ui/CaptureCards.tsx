// Inicio › "Agregar un gasto" (docs/DESIGN.md › 05): Escanear and Dictar side by side as v3 pills, both Premium. A
// Free couple's tap opens the paywall with that benefit first (src/lib/premium.ts decides). The crown is never the
// only cue: the spoken label says "Premium", and the legend line lives under the shortcut row (src/ui/Shortcuts.tsx).
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { usePlan } from '@/api/plan';
import { canUse, type PremiumFeature } from '@/lib/premium';
import { Crown } from './Crown';
import { Icon, type IconName } from './Icon';
import { PressScale } from './Press';
import { openPaywall } from './Premium';
import { space } from './tokens';
import { makeStyles, useTheme } from './theme';
import { useI18n } from '@/i18n';

export function CaptureCards() {
  const { m } = useI18n();
  const { color } = useTheme();
  const styles = useStyles();
  const { gate } = usePlan();
  const t = m.capture.home;

  const open = (feature: PremiumFeature) => {
    if (!canUse(feature, gate)) return openPaywall(feature);
    router.push(feature === 'scan' ? '/expense/scan' : '/expense/dictate');
  };

  // v3 pills; the detail line moved into the spoken label. The crown and the "Premium" in that label say the same.
  const pills: { id: PremiumFeature; icon: IconName; title: string; detail: string; a11y: string }[] = [
    { id: 'scan', icon: 'camera', title: t.scan, detail: t.scanDetail, a11y: t.scanA11y },
    { id: 'dictate', icon: 'mic', title: t.dictate, detail: t.dictateDetail, a11y: t.dictateA11y },
  ];

  return (
    <View style={{ gap: space[2] }}>
      <Text style={styles.title} accessibilityRole="header">
        {t.title}
      </Text>
      <View style={styles.row}>
        {pills.map((c) => (
          <PressScale key={c.id} accessibilityRole="button" accessibilityLabel={`${c.a11y}. ${c.detail}`} onPress={() => open(c.id)} style={styles.pill}>
            <Icon name={c.icon} size={18} color={color.ink} />
            <Text style={styles.label} numberOfLines={1}>
              {c.title}
            </Text>
            <View style={styles.crown} aria-hidden>
              <Crown size={20} />
            </View>
          </PressScale>
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  title: { ...type.label, color: color.textSecondary },
  row: { flexDirection: 'row', gap: space[2] },
  pill: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: space[4],
    backgroundColor: color.surface,
  },
  label: { ...type.row, fontSize: 15, color: color.ink, flexShrink: 1 },
  crown: { position: 'absolute', top: -5, right: -3 },
}));
