// The header of the three ways to add an expense (V3-Nuevo, V3-Escanear, V3-Dictar): × on the left, then
// Escribir · Escanear · Dictar as tabs, and an optional button on the right (Escanear's flash). Switching replaces the
// screen, so × always goes back to where the person started. Escanear and Dictar are Premium: on the Free plan their
// tab carries the crown (and says "Premium" to screen readers) and opens the paywall instead.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { usePlan } from '@/api/plan';
import { canUse } from '@/lib/premium';
import { Crown } from './Crown';
import { Icon } from './Icon';
import { PressScale } from './Press';
import { openPaywall } from './Premium';
import { font, touch } from './tokens';
import { makeStyles, useTheme } from './theme';
import { useI18n } from '@/i18n';

export type AddMode = 'write' | 'scan' | 'dictate';

const ROUTE = { write: '/expense/new', scan: '/expense/scan', dictate: '/expense/dictate' } as const;

export function AddHeader({ mode, right }: { mode: AddMode; right?: ReactNode }) {
  const { m } = useI18n();
  const { color } = useTheme();
  const styles = useStyles();
  const { gate } = usePlan();
  const t = m.expenseForm;
  const tabs: { id: AddMode; label: string; open: boolean }[] = [
    { id: 'write', label: t.modeWrite, open: true },
    { id: 'scan', label: t.modeScan, open: canUse('scan', gate) },
    { id: 'dictate', label: t.modeDictate, open: canUse('dictate', gate) },
  ];
  const pick = (tab: (typeof tabs)[number]) => {
    if (tab.id === mode) return;
    if (!tab.open && tab.id !== 'write') return openPaywall(tab.id);
    router.replace(ROUTE[tab.id]);
  };

  return (
    <View style={styles.header}>
      <PressScale accessibilityRole="button" accessibilityLabel={m.ui.close} onPress={() => router.back()} style={styles.round}>
        <Icon name="close" size={18} color={color.ink} />
      </PressScale>
      <View style={styles.tabs} accessibilityRole="tablist" accessibilityLabel={t.modesA11y}>
        {tabs.map((tab) => {
          const on = tab.id === mode;
          return (
            <PressScale
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={tab.open ? tab.label : t.modeLocked(tab.label)}
              onPress={() => pick(tab)}
              // 36 px pills inside the 44 px track; the slop makes each a full 44 px target.
              hitSlop={{ top: 4, bottom: 4 }}
              style={[styles.tab, on && styles.tabOn]}
            >
              <Text style={[styles.tabText, { color: on ? color.onPrimary : color.ink }]} numberOfLines={1}>
                {tab.label}
              </Text>
              {!tab.open && (
                <View aria-hidden>
                  <Crown size={14} />
                </View>
              )}
            </PressScale>
          );
        })}
      </View>
      {right ?? <View style={styles.spacer} />}
    </View>
  );
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  header: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  round: { width: touch, height: touch, borderRadius: touch / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  spacer: { width: touch, height: touch },
  tabs: { flexShrink: 1, height: 44, padding: 4, borderRadius: 22, backgroundColor: color.surface, flexDirection: 'row', gap: 2 },
  tab: { height: 36, paddingHorizontal: 12, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 4 },
  tabOn: { backgroundColor: color.ink, paddingHorizontal: 14 },
  tabText: { fontFamily: font.bodySemi, fontSize: 13 },
}));
