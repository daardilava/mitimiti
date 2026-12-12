// Inicio's shortcut row (docs/DESIGN.md › 05): Presupuestos · Exportar · Historial, as v3 pills. Where
// each goes is src/lib/shortcuts.ts. A Premium one shows a crown and opens the paywall on Free; its spoken label says
// Premium, and a line under the row says what the crown means, so the icon is never the only cue.
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { usePlan } from '@/api/plan';
import { isLocked, shortcutIds, shortcutTarget, type ShortcutId } from '@/lib/shortcuts';
import { Crown } from './Crown';
import { Icon, type IconName } from './Icon';
import { PressScale } from './Press';
import { openPaywall } from './Premium';
import { font, space } from './tokens';
import { makeStyles, useTheme } from './theme';
import { useI18n } from '@/i18n';

const ICON: Record<ShortcutId, IconName> = {
  budgets: 'gauge',
  export: 'share',
  history: 'history',
};

export function Shortcuts() {
  const { m } = useI18n();
  const { color } = useTheme();
  const styles = useStyles();
  const { gate } = usePlan();
  const ids = shortcutIds();

  const open = (id: ShortcutId) => {
    const target = shortcutTarget(id, gate);
    if (target.kind === 'paywall') openPaywall(target.from);
    else router.push(target.route);
  };

  return (
    <View style={{ gap: space[2] }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.row}>
        {ids.map((id) => {
          const locked = isLocked(id, gate);
          const s = m.home.shortcuts[id];
          return (
            <PressScale
              key={id}
              accessibilityRole="button"
              accessibilityLabel={locked ? `${s.a11y}, ${m.premium.badge}` : s.a11y}
              onPress={() => open(id)}
              style={styles.pill}
            >
              <Icon name={ICON[id]} size={18} color={color.ink} />
              <Text style={styles.label} numberOfLines={1}>
                {s.label}
              </Text>
              {locked && (
                <View style={styles.crown} aria-hidden>
                  <Crown size={20} />
                </View>
              )}
            </PressScale>
          );
        })}
      </ScrollView>
      {ids.some((id) => isLocked(id, gate)) && (
        <View style={styles.legend}>
          <Crown size={16} />
          <Text style={styles.legendText}>{m.home.shortcuts.crownLegend}</Text>
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  // The row runs to the screen edges so a long row (Spanish labels, large text) scrolls instead of squeezing. The
  // top padding leaves room for a crown that pokes out of its pill.
  bleed: { marginHorizontal: -space[5] },
  row: { flexGrow: 1, gap: space[2], paddingHorizontal: space[5], paddingTop: 6 },
  pill: {
    flexGrow: 1,
    height: 48,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: space[4],
    backgroundColor: color.surface,
  },
  label: { ...type.row, fontSize: 15, color: color.ink },
  crown: { position: 'absolute', top: -5, right: -3 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  legendText: { ...type.label, fontFamily: font.body, color: color.textSecondary },
}));
