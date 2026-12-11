// Pieces shared by Escanear and Dictar (docs/PLAN.md › Scan + Dictate): the Premium badge with its crown, a bottom
// sheet of choices, and the words for a split. A Free couple never gets here: the paywall opens instead. Colours from useTheme(); the crown always comes with the word "Premium".
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Couple } from '@/api/expenses';
import type { SplitMode } from '@/lib/splits';
import { Crown } from './Crown';
import { BottomSheet } from './Sheet';
import { font, radius, space, touch } from './tokens';
import { makeStyles, useTheme } from './theme';
import { useI18n, type Messages } from '@/i18n';

/** "👑 Premium": a label, so the crown is never the only cue. */
export function CrownBadge() {
  const { m } = useI18n();
  const styles = useStyles();
  return (
    <View style={styles.badge} aria-hidden>
      <Crown size={14} />
      <Text style={styles.badgeText}>{m.premium.badge}</Text>
    </View>
  );
}

/** A sheet from the bottom with a title; tapping outside or the × closes it. The shared v3 sheet, scrolling. */
export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  return (
    <BottomSheet visible={visible} title={title} onClose={onClose} scroll>
      {children}
    </BottomSheet>
  );
}

/** One choice in a Sheet: a radio row with an optional second line. */
export function Choice({ title, detail, selected, disabled, onPress }: { title: string; detail?: string; selected: boolean; disabled?: boolean; onPress: () => void }) {
  const { color, type } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled: !!disabled }}
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      disabled={disabled}
      onPress={onPress}
      style={[styles.choice, selected && styles.choiceOn, disabled && { opacity: 0.5 }]}
    >
      <View style={[styles.ring, { borderColor: selected ? color.ink : color.iconOff }]}>{selected && <View style={styles.dot} />}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 15 }]}>{title}</Text>
        {detail ? <Text style={[type.label, { color: color.textSecondary, fontFamily: font.body }]}>{detail}</Text> : null}
      </View>
    </Pressable>
  );
}

/**
 * A split in words, from the stored form (splitPct is the payer's share): "Mitad y mitad", "Diego 60 % · Ana 40 %",
 * "Todo le toca a Ana", "Personal de Diego". The same words as the form.
 */
export function splitLabel(m: Messages, couple: Pick<Couple, 'me' | 'partner'>, paidBy: string, splitMode: SplitMode, splitPct: number | null | undefined): string {
  const { me, partner } = couple;
  const payerIsMe = paidBy === me.id;
  const payer = payerIsMe ? me.name : partner.name;
  const other = payerIsMe ? partner.name : me.name;
  switch (splitMode) {
    case 'half':
      return m.expenseForm.half;
    case 'pct': {
      const myPct = payerIsMe ? (splitPct ?? 50) : 100 - (splitPct ?? 50);
      return m.capture.dictate.pct(me.name, String(myPct), partner.name, String(100 - myPct));
    }
    case 'other':
      return m.expenseForm.other(other);
    case 'personal':
      return m.expenseForm.personal(payer);
  }
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: space[2],
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: color.goldTint,
  },
  badgeText: { ...type.effect, color: color.goldText },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: touch + 8,
    paddingVertical: space[3],
    paddingHorizontal: space[4],
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.option,
    backgroundColor: color.surface,
  },
  choiceOn: { borderColor: color.ink, borderWidth: 2 },
  ring: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.ink },
}));
