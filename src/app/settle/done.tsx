import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useMyBalance } from '@/api/balance';
import { useCouple } from '@/api/expenses';
import { balanceHeadline } from '@/lib/balance';
import { formatMoney } from '@/lib/money';
import { paidSentence, type SettleMethod } from '@/lib/settle';
import { TextLink } from '@/ui/Auth';
import { Confetti } from '@/ui/Confetti';
import { Miti } from '@/ui/Miti';
import { NavButton, Screen } from '@/ui/Screen';
import { UndoPaymentSheet } from '@/ui/UndoPayment';
import { font, radius, space } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

// 10 · Pago registrado: the payment just recorded and the balance after it. "Deshacer este pago" takes it back at once
// (a wrong amount, a double tap), then returns to Inicio.
export default function SettleDone() {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const params = useLocalSearchParams<{ id?: string; amount: string; method: SettleMethod; from: string; to: string }>();
  const [undoing, setUndoing] = useState(false);
  const couple = useCouple().data;
  const balance = useMyBalance();

  const nameOf = (id: string) => (id === couple?.me.id ? couple?.me.name : couple?.partner.name) ?? '';
  const currency = couple?.currency ?? 'COP';
  // useRecordSettlement waits for the balance to refetch before navigating here, so this is already the new one.
  const net = balance.data;

  return (
    <Screen
      title={m.settleScreen.doneTitle}
      // The big title below says it; an empty header keeps the top spacing without repeating it.
      header={<View />}
      footer={
        <View style={{ gap: space[3] }}>
          <NavButton label={m.settleScreen.backHome} onPress={() => router.dismissTo('/')} />
          <NavButton label={m.settleScreen.seeActivity} kind="secondary" onPress={() => router.dismissTo('/activity')} />
        </View>
      }
    >
      {/* Ending up even is one of v3's big moments: confetti once (none with Reduce Motion). */}
      {net === 0 && <Confetti />}
      <View style={styles.hero}>
        {/* v3: Miti instead of a green check; feliz once they are even (settled is said with Miti feliz). */}
        <Miti size={96} face={net === 0 ? 'feliz' : 'contento'} animated />
        <Text style={[type.screenTitle, { textAlign: 'center' }]} accessibilityRole="header">
          {m.settleScreen.doneTitle}
        </Text>
        {couple && (
          <Text style={[type.body, { color: color.textSecondary, textAlign: 'center', fontSize: 16, lineHeight: 23 }]}>
            {paidSentence(nameOf(params.from), nameOf(params.to), Number(params.amount), params.method, currency, m)}
          </Text>
        )}
      </View>

      <View style={styles.card} accessibilityLiveRegion="polite">
        <Text style={[type.label, { color: color.textSecondary, fontFamily: font.body, fontSize: 13 }]}>{m.settleScreen.currentBalance}</Text>
        {net === undefined || !couple ? (
          <Text style={[type.heading, { color: color.textSecondary }]}>{m.settleScreen.calculating}</Text>
        ) : (
          <Text style={[type.heading, styles.tabular, { fontSize: 20 }]}>
            {net === 0 ? m.balance.even : `${balanceHeadline(net, couple.partner.name, m)} ${formatMoney(net, currency)}`}
          </Text>
        )}
      </View>

      {couple && params.id && (
        <>
          <View style={{ alignItems: 'center' }}>
            <TextLink label={m.undoPayment.link} onPress={() => setUndoing(true)} />
          </View>
          <UndoPaymentSheet
            payment={{ id: params.id, fromUser: params.from, toUser: params.to, amountMinor: Number(params.amount) }}
            couple={couple}
            visible={undoing}
            onClose={() => setUndoing(false)}
            onUndone={() => router.dismissTo('/')}
          />
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  hero: { alignItems: 'center', gap: space[3], marginTop: space[8] },
  card: { gap: 2, backgroundColor: color.surface, borderRadius: radius.card, padding: space[4], marginTop: space[2] },
  tabular: { fontVariant: ['tabular-nums'] },
}));
