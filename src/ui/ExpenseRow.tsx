// "Filas de movimientos": the title and, under it, who paid and what it means for me; the amount and the date on the right.
// Used by Home (Recientes, on the hero card: `onHero`) and Movimientos (`lead="person"`). v3 (D9): on Home the category
// sits on a neutral circle; category colours are kept for Resumen's charts. In Movimientos the row leads with the
// payer's 36 px circle, the line under the title starts with the category, and the day heading carries the date.
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Settlement } from '@/api/balance';
import type { Couple, Expense } from '@/api/expenses';
import { paymentTitle } from '@/lib/activity';
import { expenseEffectLabel, expenseLine } from '@/lib/balance';
import { formatMoney } from '@/lib/money';
import { Avatar } from './Avatar';
import { Icon, type IconName } from './Icon';
import { UndoPaymentSheet } from './UndoPayment';
import { font, space } from './tokens';
import { useI18n } from '@/i18n';
import { makeStyles, useTheme } from './theme';


/** What a row starts with: the category (Home) or the person who paid (Movimientos, where the day heading has the date). */
type Lead = 'category' | 'person';

/** "Pagó Ana" → "pagó Ana", to follow the category: "Súper · pagó Ana · le debes $40.000". */
const lowerFirst = (text: string) => text.charAt(0).toLocaleLowerCase() + text.slice(1);

export function ExpenseRow({ expense: e, couple, onHero, lead = 'category' }: { expense: Expense; couple: Couple; onHero?: boolean; lead?: Lead }) {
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
  const byPerson = lead === 'person';
  const payerPerson = mine ? couple.me : couple.partner;

  return (
    <Link href={{ pathname: '/expense/[id]', params: { id: e.id } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={m.rows.expenseA11y(e.description || cat.name, amount, payer, d.shortDate(e.spentOn), effect.text)}
        style={StyleSheet.flatten([styles.row, byPerson && styles.personRow])}
      >
        {byPerson ? (
          <Avatar name={payerPerson.name} isMe={mine} avatar={payerPerson.avatar} size={36} />
        ) : (
          <View style={StyleSheet.flatten([styles.tile, { backgroundColor: onHero ? color.heroRaised : color.surface2 }])}>
            <Icon name={cat.icon as IconName} size={18} color={text} />
          </View>
        )}
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={[type.row, styles.title, { color: text }]} numberOfLines={1}>
            {e.description || cat.name}
          </Text>
          {/* In Movimientos the line also names the category: two lines, so "te deben $142.500" is never cut. */}
          <Text style={[type.meta, { color: lineColor, fontFamily: font.body }]} numberOfLines={byPerson ? 2 : 1}>
            {byPerson && e.description ? `${cat.name} · ${lowerFirst(line)}` : line}
          </Text>
        </View>
        {byPerson ? (
          <Text style={[type.row, styles.title, styles.figure, { color: text }]}>{amount}</Text>
        ) : (
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text style={[type.row, styles.title, styles.figure, { color: text }]}>{amount}</Text>
            <Text style={[type.meta, { color: meta, fontFamily: font.body }]}>{d.shortDate(e.spentOn)}</Text>
          </View>
        )}
      </Pressable>
    </Link>
  );
}

/** "Ana le pagó a Diego · Transferencia · 3 oct", the amount and "Pago". Neutral since v3 (D3): the word says it.
 * In Movimientos (`lead="person"`): an ink circle with ⇄, "Pago · Transferencia" under the title, only the amount. */
export function PaymentRow({ payment: p, couple, lead = 'category' }: { payment: Settlement; couple: Couple; lead?: Lead }) {
  const { color, type } = useTheme();
  const styles = useStyles();
  const names = { [couple.me.id]: couple.me.name, [couple.partner.id]: couple.partner.name };
  const { m, d } = useI18n();
  const title = paymentTitle(p, names, m);
  const amount = formatMoney(p.amountMinor, couple.currency);
  const byPerson = lead === 'person';
  const detail = byPerson ? m.rows.paymentLine(m.activity.methods[p.method]) : `${m.activity.methods[p.method]} · ${d.shortDate(p.paidOn)}`;
  // Tapping a payment offers to undo it, for one recorded by mistake.
  const [undoing, setUndoing] = useState(false);

  return (
    <>
      <Pressable
        style={StyleSheet.flatten([styles.row, byPerson && styles.personRow])}
        accessibilityRole="button"
        accessibilityLabel={m.rows.paymentA11y(title, amount, byPerson ? `${m.activity.methods[p.method]} · ${d.shortDate(p.paidOn)}` : detail)}
        accessibilityHint={m.undoPayment.rowHint}
        onPress={() => setUndoing(true)}
      >
        <View style={StyleSheet.flatten(byPerson ? [styles.tile, styles.personTile, { backgroundColor: color.ink }] : [styles.tile, { backgroundColor: color.surface2 }])}>
          <Icon name="swap" size={byPerson ? 16 : 18} color={byPerson ? color.onPrimary : color.ink} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.row, styles.title]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[type.meta, { color: color.textSecondary, fontFamily: font.body }]} numberOfLines={1}>
            {detail}
          </Text>
        </View>
        {byPerson ? (
          <Text style={[type.row, styles.title, styles.figure]}>{amount}</Text>
        ) : (
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text style={[type.row, styles.title, styles.figure]}>{amount}</Text>
            <Text style={[type.effect, { color: color.positiveText }]}>{m.rows.payment}</Text>
          </View>
        )}
      </Pressable>
      <UndoPaymentSheet payment={p} couple={couple} visible={undoing} onClose={() => setUndoing(false)} />
    </>
  );
}

const useStyles = makeStyles(() => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: 10, minHeight: 52 },
  tile: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  // Movimientos (v3): 62 px rows led by a 36 px circle.
  personRow: { minHeight: 62 },
  personTile: { width: 36, height: 36, borderRadius: 18 },
  title: { fontSize: 15 },
  figure: { fontFamily: font.bodyBold, fontVariant: ['tabular-nums'] },
}));
