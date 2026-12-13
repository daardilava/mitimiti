// Pieces shared by Escanear and Dictar (docs/PLAN.md › Scan + Dictate): a bottom sheet of choices, and the words for
// a split. A Free couple never gets here: the paywall opens instead. Colours from useTheme().
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Couple } from '@/api/expenses';
import type { SplitMode } from '@/lib/splits';
import { BottomSheet } from './Sheet';
import { font } from './tokens';
import { makeStyles, useTheme } from './theme';
import type { Messages } from '@/i18n';

/** A sheet from the bottom with a title; tapping outside or the × closes it. The shared v3 sheet, scrolling. */
export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  return (
    <BottomSheet visible={visible} title={title} onClose={onClose} scroll onBackground>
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
      <View style={[styles.ring, selected ? styles.ringOn : { borderColor: color.iconOff }]} />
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
  // V3-Nuevo's sheet options: white cards; the picked one gets a 2 px ink ring and a filled tick.
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 2,
    borderColor: color.surface,
    borderRadius: 20,
    backgroundColor: color.surface,
  },
  choiceOn: { borderColor: color.ink },
  ring: { width: 22, height: 22, borderRadius: 11, borderWidth: 2 },
  ringOn: { borderWidth: 7, borderColor: color.ink },
}));
