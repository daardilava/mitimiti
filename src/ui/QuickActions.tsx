// Inicio's row of three pills (V3-Inicio, V3-Gratis): Escanear · Dictar · Exportar, all Premium. On the Free plan each
// carries the crown and a tap opens the paywall with that benefit first; with Premium the crown goes away. The crown is
// never the only cue: a locked pill's spoken label says "Premium".
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { usePlan } from '@/api/plan';
import type { Benefit } from '@/lib/paywall';
import { canUseFeature } from '@/lib/plans';
import { canUse } from '@/lib/premium';
import { Crown } from './Crown';
import { Icon, type IconName } from './Icon';
import { PressScale } from './Press';
import { openPaywall } from './Premium';
import { space } from './tokens';
import { makeStyles, useTheme } from './theme';
import { useI18n } from '@/i18n';

type Action = { id: Benefit; icon: IconName; label: string; detail: string; a11y: string; route: '/expense/scan' | '/expense/dictate' | '/export'; open: boolean };

export function QuickActions() {
  const { m } = useI18n();
  const { color } = useTheme();
  const styles = useStyles();
  const { gate } = usePlan();
  const t = m.capture.home;

  const actions: Action[] = [
    { id: 'scan', icon: 'camera', label: t.scan, detail: t.scanDetail, a11y: t.scanA11y, route: '/expense/scan', open: canUse('scan', gate) },
    { id: 'dictate', icon: 'mic', label: t.dictate, detail: t.dictateDetail, a11y: t.dictateA11y, route: '/expense/dictate', open: canUse('dictate', gate) },
    { id: 'export', icon: 'share', label: t.exportLabel, detail: t.exportDetail, a11y: t.exportA11y, route: '/export', open: canUseFeature(gate, 'export') },
  ];

  return (
    <View style={styles.row}>
      {actions.map((a) => (
        <PressScale
          key={a.id}
          accessibilityRole="button"
          // The a11y strings end in "Premium"; with Premium the plain label says it.
          accessibilityLabel={a.open ? `${a.label}. ${a.detail}` : `${a.a11y}. ${a.detail}`}
          onPress={() => (a.open ? router.push(a.route) : openPaywall(a.id))}
          style={styles.pill}
        >
          <Icon name={a.icon} size={18} color={color.ink} />
          <Text style={styles.label} numberOfLines={1}>
            {a.label}
          </Text>
          {!a.open && (
            <View style={styles.crown} aria-hidden>
              <Crown size={20} />
            </View>
          )}
        </PressScale>
      ))}
    </View>
  );
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  // Room above for a crown that pokes out of its pill.
  row: { flexDirection: 'row', gap: space[2], paddingTop: 6, marginTop: -6 },
  pill: {
    flex: 1,
    minWidth: 0,
    height: 48,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: space[2],
    backgroundColor: color.surface,
  },
  label: { ...type.row, fontSize: 15, color: color.ink, flexShrink: 1 },
  crown: { position: 'absolute', top: -5, right: -3 },
}));
