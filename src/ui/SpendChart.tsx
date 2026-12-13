// Movimientos (v3): a 46 px strip of shared spending per day, stacked by who paid: coral (your partner) on top of
// teal (you). Days without shared spending show a 3 px line; a period without any shows no strip. Tapping a bar
// opens that day (the Día view); the bars tile the strip, so any tap lands on a day. One accessible element: its
// label sums the period by person, and the list below (rows with the payer's initial and name) is the table view,
// so colour is never the only cue.
import { Pressable, StyleSheet, View } from 'react-native';
import type { DaySpend } from '@/lib/activity';
import { formatMoney, type Currency } from '@/lib/money';
import { space } from './tokens';
import { useI18n } from '@/i18n';
import { makeStyles, useTheme } from './theme';

const STRIP_HEIGHT = 46;
const BAR_MAX = 40;
const EMPTY_BAR = 3;

interface Props {
  days: DaySpend[];
  currency: Currency;
  meName: string;
  partnerName: string;
  /** Opens one day: the bar tapped. */
  onPickDay: (date: string) => void;
}

export function SpendStrip({ days, currency, meName, partnerName, onPickDay }: Props) {
  const { color } = useTheme();
  const styles = useStyles();
  const { m } = useI18n();
  const fmt = (minor: number) => formatMoney(minor, currency);
  const mine = days.reduce((sum, d) => sum + d.mineMinor, 0);
  const theirs = days.reduce((sum, d) => sum + d.theirsMinor, 0);
  // Nothing shared in the period: a row of empty marks says nothing the empty state doesn't.
  if (mine + theirs === 0) return null;
  const max = Math.max(1, ...days.map((d) => d.mineMinor + d.theirsMinor));

  // The bars tile the whole strip, full height, so a tap anywhere lands on a day. Screen readers get one image
  // with the period's totals; each day is in the list below.
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={m.chart.a11y(meName, fmt(mine), partnerName, fmt(theirs))} style={styles.strip}>
      {days.map((d) => {
        const sum = d.mineMinor + d.theirsMinor;
        return (
          <Pressable key={d.date} accessible={false} focusable={false} onPress={() => onPickDay(d.date)} style={styles.bar}>
            {d.theirsMinor > 0 && <View style={[styles.top, { height: (d.theirsMinor / max) * BAR_MAX, backgroundColor: color.partner }]} />}
            <View
              style={[
                d.theirsMinor > 0 ? null : styles.top,
                { height: sum ? (d.mineMinor / max) * BAR_MAX : EMPTY_BAR, backgroundColor: sum ? color.me : color.line },
              ]}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(() => StyleSheet.create({
  strip: { height: STRIP_HEIGHT, flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 1, marginTop: -space[2] },
  // The 2 px gap between bars is padding inside each one, so it still counts as part of that day.
  bar: { flex: 1, minWidth: 0, height: '100%', justifyContent: 'flex-end', gap: 1, paddingHorizontal: 1 },
  top: { borderTopLeftRadius: 2, borderTopRightRadius: 2 },
}));
