import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCouple, useDeleteExpense, useExpense } from '@/api/expenses';
import { formatMoney } from '@/lib/money';
import { expenseEffect, splitShares } from '@/lib/splits';
import { Avatar } from '@/ui/Avatar';
import { Icon, type IconName } from '@/ui/Icon';
import { Miti } from '@/ui/Miti';
import { PressScale } from '@/ui/Press';
import { ProgressBar } from '@/ui/ProgressBar';
import { Loading, NavButton } from '@/ui/Screen';
import { BottomSheet } from '@/ui/Sheet';
import { button, font, radius, space, touch } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

// 07 · Detalle del gasto (v3: V3-Detalle). «Entre ustedes» (reactions, notes) is a later feature.
export default function ExpenseDetail() {
  const { m, d } = useI18n();
  const { color, type, categories } = useTheme();
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const couple = useCouple();
  const query = useExpense(id);
  const remove = useDeleteExpense();
  const [confirming, setConfirming] = useState(false);

  const expense = query.data;
  if (!couple.data || !expense) {
    return <Loading title={m.expense.detailTitle} error={couple.error ?? query.error} notFound={query.data === null} />;
  }

  const { me, partner, currency } = couple.data;
  const fmt = (n: number) => formatMoney(n, currency);
  const cat = categories[expense.category];
  const payerIsMe = expense.paidBy === me.id;
  const payer = payerIsMe ? me : partner;
  const other = payerIsMe ? partner : me;
  const shares = splitShares(expense);
  const mine = payerIsMe ? shares.payer : shares.partner;
  const myPct = expense.amountMinor ? Math.round((mine / expense.amountMinor) * 100) : 0;
  const effect = expenseEffect(expense, me.id);
  const amountText = fmt(expense.amountMinor);

  const splitName =
    expense.splitMode === 'pct'
      ? m.expense.splitPct
      : expense.splitMode === 'other'
        ? m.expense.splitOther(other.name)
        : expense.splitMode === 'personal'
          ? m.expense.splitPersonal
          : m.expense.splitHalf;
  const effectLine =
    expense.splitMode === 'personal'
      ? m.expense.effectPersonal
      : effect > 0
        ? m.expense.effectOwedToYou(partner.name, fmt(effect))
        : effect < 0
          ? m.expense.effectYouOwe(fmt(effect), partner.name)
          : m.expense.effectNone;
  const effectColors =
    effect > 0
      ? { backgroundColor: color.positiveTint, color: color.positiveText }
      : effect < 0
        ? { backgroundColor: color.negativeTint, color: color.negative }
        : { backgroundColor: color.neutralTint, color: color.textSecondary };

  const openEdit = () => router.push({ pathname: '/expense/[id]/edit', params: { id: expense.id } });
  const confirmDelete = () =>
    remove.mutate(expense.id, {
      onSuccess: () => {
        setConfirming(false);
        if (router.canGoBack()) router.back();
        else router.replace('/');
      },
    });

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <PressScale accessibilityRole="button" accessibilityLabel={m.ui.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.roundButton}>
          <Icon name="back" size={18} color={color.ink} />
        </PressScale>
        <Text style={[type.bar, styles.title]} accessibilityRole="header" numberOfLines={1}>
          {m.expense.detailTitle}
        </Text>
        <PressScale accessibilityRole="button" accessibilityLabel={m.expense.edit} onPress={openEdit} style={styles.roundButton}>
          <Icon name="edit" size={18} color={color.ink} />
        </PressScale>
        <PressScale accessibilityRole="button" accessibilityLabel={m.expense.delete} onPress={() => setConfirming(true)} style={styles.roundButton}>
          <Icon name="trash" size={18} color={color.danger} />
        </PressScale>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          {/* v3 (D9): the category on a neutral tile; its colour is kept for Resumen's charts. */}
          <View style={styles.catTile}>
            <Icon name={cat.icon as IconName} size={26} color={color.ink} />
          </View>
          <Text style={styles.description}>{expense.description}</Text>
          <Text style={styles.amount} accessibilityLabel={m.expense.amountA11y(amountText)} adjustsFontSizeToFit numberOfLines={1}>
            {amountText}
          </Text>
          <Text style={styles.meta}>
            {cat.name} · {d.longDate(expense.spentOn)}
          </Text>
        </View>

        <View style={styles.card}>
          <View style={[styles.line, styles.divided]}>
            <Text style={styles.muted}>{m.expense.paid}</Text>
            <Avatar name={payer.name} isMe={payerIsMe} avatar={payer.avatar} size={28} />
            <Text style={styles.value}>{payer.name}</Text>
          </View>
          <View style={styles.line}>
            <Text style={styles.muted}>{m.expense.split}</Text>
            <Text style={styles.value}>{splitName}</Text>
          </View>
          <View style={{ gap: space[3], marginTop: space[1] }}>
            {[
              { person: me, isMe: true, amount: mine, pct: myPct, bar: color.me },
              { person: partner, isMe: false, amount: expense.amountMinor - mine, pct: 100 - myPct, bar: color.partner },
            ].map((s) => (
              <View key={s.person.id} style={{ gap: 6 }} accessible accessibilityLabel={m.expense.shareA11y(s.person.name, fmt(s.amount), s.pct)}>
                <View style={[styles.line, { minHeight: 0, gap: space[2] }]}>
                  <Avatar name={s.person.name} isMe={s.isMe} avatar={s.person.avatar} size={24} />
                  <Text style={[type.body, { flex: 1, fontSize: 14 }]}>{m.expense.shareOf(s.person.name)}</Text>
                  <Text style={[type.label, { fontFamily: font.body, fontSize: 14, color: color.textSecondary }]}>{s.pct}%</Text>
                  <Text style={styles.shareAmount}>{fmt(s.amount)}</Text>
                </View>
                <ProgressBar segments={[{ value: s.pct / 100, color: s.bar }]} height={6} />
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.effect, { backgroundColor: effectColors.backgroundColor }]}>
          <Icon name="swap" size={18} color={effectColors.color} />
          <Text style={[type.row, { flex: 1, fontSize: 14, lineHeight: 20, color: effectColors.color }]}>{effectLine}</Text>
        </View>
      </ScrollView>

      {/* Editar pinned at the bottom (V3-Detalle); still also in the header. */}
      <View style={styles.footer}>
        <PressScale accessibilityRole="button" accessibilityLabel={m.expense.edit} onPress={openEdit} style={styles.secondary}>
          <Icon name="edit" size={18} color={color.ink} />
          <Text style={[type.row, { fontSize: 15 }]}>{m.expense.edit}</Text>
        </PressScale>
      </View>

      {/* V3-Detalle: Miti beside the question and what deleting does, then Eliminar (red) and Cancelar. */}
      <BottomSheet visible={confirming} label={m.expense.confirmTitle} closeButton={false} onClose={() => setConfirming(false)}>
        <View style={styles.confirm}>
          {/* Miti atento: careful confirmations (DESIGN_V3.md §7). */}
          <Miti size={56} face="atento" animated />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[type.heading, { fontSize: 19 }]} accessibilityRole="header">
              {m.expense.confirmTitle}
            </Text>
            <Text style={[type.body, { fontSize: 14, lineHeight: 20, color: color.textSecondary }]}>
              {m.expense.confirmBody(expense.description, amountText)}
            </Text>
          </View>
        </View>
        {remove.error && (
          <Text style={[type.label, { color: color.negative }]} accessibilityRole="alert">
            {m.expense.deleteFailed}
          </Text>
        )}
        <NavButton kind="danger" label={remove.isPending ? m.expense.deleting : m.expense.delete} onPress={confirmDelete} disabled={remove.isPending} />
        <NavButton kind="secondary" label={m.expense.cancel} onPress={() => setConfirming(false)} />
      </BottomSheet>
    </SafeAreaView>
  );
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.background },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space[5] },
  roundButton: { width: touch, height: touch, borderRadius: touch / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  // Centred between the back button and the two actions on the right.
  title: { flex: 1, textAlign: 'center', marginRight: -(touch + 6) },
  content: { paddingHorizontal: space[5], paddingTop: space[2], paddingBottom: 28, gap: 10 },
  hero: { alignItems: 'center', paddingTop: space[2], paddingBottom: space[2] },
  catTile: { width: 60, height: 60, borderRadius: 20, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  description: { fontFamily: font.bodySemi, fontSize: 17, color: color.textStrong2, textAlign: 'center', marginTop: 10 },
  amount: { ...type.figureLarge, fontSize: 48, lineHeight: 52, marginTop: 2 },
  meta: { fontFamily: font.body, fontSize: 14, color: color.textSecondary, marginTop: 2 },
  card: { backgroundColor: color.surface, borderRadius: radius.card, paddingTop: space[1], paddingHorizontal: space[4], paddingBottom: 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 52 },
  divided: { borderBottomWidth: 1, borderBottomColor: color.line },
  muted: { fontFamily: font.body, fontSize: 14, color: color.textSecondary, flex: 1 },
  value: { ...type.row, fontSize: 15 },
  shareAmount: { ...type.row, fontFamily: font.bodyBold, fontSize: 14, minWidth: 72, textAlign: 'right', fontVariant: ['tabular-nums'] },
  effect: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14, paddingHorizontal: space[4], borderRadius: radius.notice },
  footer: { paddingHorizontal: space[5], paddingTop: space[3], paddingBottom: space[3], backgroundColor: color.background },
  secondary: {
    height: button.secondary,
    flexDirection: 'row',
    gap: space[2],
    borderRadius: button.secondary / 2,
    backgroundColor: color.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirm: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: space[2] },
}));
