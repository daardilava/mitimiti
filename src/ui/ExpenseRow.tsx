// "Filas de movimientos": the title and, under it, who paid and what it means for me; the amount and the date on the right.
// Used by Home (Recientes, on the hero card: `onHero`) and Movimientos. v3 (D9): the category sits on a neutral
// circle; category colours are kept for Resumen's charts.
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Settlement } from '@/api/balance';
import type { Couple, Expense } from '@/api/expenses';
import { paymentTitle } from '@/lib/activity';
import { expenseEffectLabel, expenseLine } from '@/lib/balance';
import { formatMoney } from '@/lib/money';
import { Icon, type IconName } from './Icon';
import { UndoPaymentSheet } from './UndoPayment';
import { font, space } from './tokens';
import { useI18n } from '@/i18n';
import { makeStyles, useTheme } from './theme';


export function ExpenseRow({ expense: e, couple, onHero }: { expense: Expense; couple: Couple; onHero?: boolean }) {
  const { color, type, categories } = useTheme();
  const styles = useStyles();
  const text = onHero ? color.onHero : color.ink;
  const meta = onHero ? color.onInkMuted : color.textSecondary;
  const cat = categories[e.category];
  const mine = e.paidBy === couple.me.id;
  const payer = mine ? couple.me.name : couple.partner.name;
  const { m, d } = useI18n();
  const effect = expenseEffectLabel(e, couple.me.id, couple.currency, m);
  const amount = formatMoney(e.amountMinor, couple.currency);
  // v3: "Pagaste tú · te deben $142.500" under the title; on surfaces in the payer's text colour (teal is you, coral
  // your partner), muted on the hero card. The words always say it.
  const line = expenseLine(e, couple.me.id, couple.partner.name, couple.currency, m);
  const lineColor = onHero || e.splitMode === 'personal' ? meta : mine ? color.meText : color.partnerText;

  return (
    <Link href={{ pathname: '/expense/[id]', params: { id: e.id } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={m.rows.expenseA11y(e.description || cat.name, amount, payer, d.shortDate(e.spentOn), effect.text)}
        style={styles.row}
      >
        <View style={StyleSheet.flatten([styles.tile, { backgroundColor: onHero ? color.heroRaised : color.surface2 }])}>
          <Icon name={cat.icon as IconName} size={18} color={text} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={[type.row, styles.title, { color: text }]} numberOfLines={1}>
            {e.description || cat.name}
          </Text>
          <Text style={[type.meta, { color: lineColor, fontFamily: font.body }]} numberOfLines={1}>
            {line}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Text style={[type.row, styles.title, styles.figure, { color: text }]}>{amount}</Text>
          <Text style={[type.meta, { color: meta, fontFamily: font.body }]}>{d.shortDate(e.spentOn)}</Text>
        </View>
      </Pressable>
    </Link>
  );
}

/** "Ana le pagó a Diego · Transferencia · 3 oct", the amount and "Pago". Neutral since v3 (D3): the word says it. */
export function PaymentRow({ payment: p, couple }: { payment: Settlement; couple: Couple }) {
  const { color, type } = useTheme();
  const styles = useStyles();
  const names = { [couple.me.id]: couple.me.name, [couple.partner.id]: couple.partner.name };
  const { m, d } = useI18n();
  const title = paymentTitle(p, names, m);
  const amount = formatMoney(p.amountMinor, couple.currency);
  const detail = `${m.activity.methods[p.method]} · ${d.shortDate(p.paidOn)}`;
  // Tapping a payment offers to undo it, for one recorded by mistake.
  const [undoing, setUndoing] = useState(false);

  return (
    <>
      <Pressable
        style={styles.row}
        accessibilityRole="button"
        accessibilityLabel={m.rows.paymentA11y(title, amount, detail)}
        accessibilityHint={m.undoPayment.rowHint}
        onPress={() => setUndoing(true)}
      >
        <View style={StyleSheet.flatten([styles.tile, { backgroundColor: color.surface2 }])}>
          <Icon name="swap" size={18} color={color.ink} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.row, styles.title]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[type.meta, { color: color.textSecondary, fontFamily: font.body }]} numberOfLines={1}>
            {detail}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Text style={[type.row, styles.title, styles.figure]}>{amount}</Text>
          <Text style={[type.effect, { color: color.positiveText }]}>{m.rows.payment}</Text>
        </View>
      </Pressable>
      <UndoPaymentSheet payment={p} couple={couple} visible={undoing} onClose={() => setUndoing(false)} />
    </>
  );
}

const useStyles = makeStyles(() => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: 10, minHeight: 52 },
  tile: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15 },
  figure: { fontFamily: font.bodyBold, fontVariant: ['tabular-nums'] },
}));
