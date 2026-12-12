import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { coupleKey, expenseKeys, useCouple, useExpenses } from '@/api/expenses';
import { isoDate, monthOf, shiftMonth } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { monthSummary, sharedCountLabel } from '@/lib/summary';
import { Icon, type IconName } from '@/ui/Icon';
import { PeriodNav } from '@/ui/PeriodNav';
import { Miti } from '@/ui/Miti';
import { NavButton, Pending, Screen } from '@/ui/Screen';
import { ProfileButton } from '@/ui/ProfileButton';
import { font, radius, space } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

// 11 · Resumen: the month's shared spending by category, who paid, what each one's share was, and personal spending.
export default function Summary() {
  const { m, d } = useI18n();
  const { color, type, categories } = useTheme();
  const styles = useStyles();
  const client = useQueryClient();
  const couple = useCouple();
  const expenses = useExpenses();
  const thisMonth = monthOf(isoDate(new Date()));
  const [month, setMonth] = useState(thisMonth);

  const me = couple.data?.me;
  const summary = useMemo(() => (expenses.data && me ? monthSummary(expenses.data, month, me.id) : null), [expenses.data, me, month]);

  if (!summary || !couple.data) {
    return (
      <Screen title={m.summaryScreen.title} action={<ProfileButton />}>
        <Pending failed={couple.isError || expenses.isError} onRetry={() => [coupleKey, expenseKeys.all].forEach((queryKey) => client.invalidateQueries({ queryKey }))} />
      </Screen>
    );
  }

  const { partner, currency } = couple.data;
  const fmt = (minor: number) => formatMoney(minor, currency);
  const max = summary.byCategory[0]?.totalMinor ?? 0;
  // Paid − share is this month's effect on the balance (payments between them are not spending).
  const overShare = summary.paid.mineMinor - summary.share.mineMinor;

  return (
    <Screen title={m.summaryScreen.title} action={<ProfileButton />}>
      <PeriodNav
        title={d.monthLabel(month)}
        onPrevious={() => setMonth(shiftMonth(month, -1))}
        onNext={() => setMonth(shiftMonth(month, 1))}
        nextDisabled={month >= thisMonth}
      />

      {/* v3: the month's total is the screen's one hero card. */}
      <View style={styles.hero}>
        <Text style={[type.label, { color: color.onInk, fontFamily: font.body, fontSize: 13 }]}>{m.summaryScreen.shared}</Text>
        <Text style={[type.hero, styles.tabular, { color: color.onHero }]} adjustsFontSizeToFit numberOfLines={1}>
          {fmt(summary.sharedTotalMinor)}
        </Text>
        <Text style={[type.body, { color: color.onInk, fontSize: 14 }]}>{sharedCountLabel(summary.sharedCount, m)}</Text>
      </View>

      {summary.sharedCount === 0 ? (
        <View style={styles.empty}>
          <Miti size={64} face="dormido" animated />
          <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 18, textAlign: 'center', marginTop: space[1] }]}>{m.summaryScreen.emptyTitle(d.monthNameOf(month))}</Text>
          <Text style={[type.body, { color: color.textSecondary, textAlign: 'center', fontSize: 15 }]}>
            {month >= thisMonth ? m.summaryScreen.emptyNow : m.summaryScreen.emptyPast}
          </Text>
        </View>
      ) : (
        <>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            {m.summaryScreen.byCategory}
          </Text>
          <View style={styles.list}>
            {summary.byCategory.map((c, i) => {
              const cat = categories[c.category];
              return (
                <View key={c.category} style={[styles.categoryItem, i > 0 && styles.divider]} accessible accessibilityLabel={m.summaryScreen.categoryA11y(cat.name, fmt(c.totalMinor), c.pct)}>
                  <View style={styles.categoryRow}>
                    <View style={[styles.tile, { backgroundColor: cat.tint }]}>
                      <Icon name={cat.icon as IconName} size={20} color={cat.color} />
                    </View>
                    <Text style={[type.row, { flex: 1 }]} numberOfLines={1}>
                      {cat.name}
                    </Text>
                    <Text style={[type.meta, styles.tabular, { color: color.textSecondary, fontSize: 13 }]}>{c.pct}%</Text>
                    <Text style={[type.row, styles.tabular, styles.amount]}>{fmt(c.totalMinor)}</Text>
                  </View>
                  {/* Bars are relative to the largest category, like the design; the text carries the share. */}
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${(c.totalMinor / max) * 100}%`, backgroundColor: cat.color }]} />
                  </View>
                </View>
              );
            })}
          </View>

          <SplitCard
            title={m.summaryScreen.whoPaid}
            meName={couple.data.me.name}
            partnerName={partner.name}
            mine={summary.paid.mineMinor}
            theirs={summary.paid.theirsMinor}
            minePct={summary.paid.minePct}
            theirsPct={summary.paid.theirsPct}
            fmt={fmt}
          />

          <SplitCard
            title={m.summaryScreen.shares}
            meName={couple.data.me.name}
            partnerName={partner.name}
            mine={summary.share.mineMinor}
            theirs={summary.share.theirsMinor}
            minePct={summary.share.minePct}
            theirsPct={summary.share.theirsPct}
            fmt={fmt}
            note={
              overShare === 0
                ? m.summaryScreen.exactShares
                : overShare > 0
                  ? m.summaryScreen.putMore(couple.data.me.name, fmt(overShare))
                  : m.summaryScreen.putMore(partner.name, fmt(-overShare))
            }
          />
        </>
      )}

      {/* v3: personal spending sits apart, on the darker cream: it never enters the balance. */}
      <View style={[styles.card, styles.personal]}>
        <Text style={styles.cardTitle}>{m.summaryScreen.personal}</Text>
        <Text style={[type.heading, styles.tabular]}>{fmt(summary.personal.totalMinor)}</Text>
        <Text style={[type.body, { color: color.textSecondary, fontSize: 15 }]}>
          {summary.personal.count === 0
            ? m.summaryScreen.noPersonal
            : m.summaryScreen.personalSplit(couple.data.me.name, fmt(summary.personal.mineMinor), partner.name, fmt(summary.personal.theirsMinor))}
        </Text>
      </View>

      <NavButton href="/budgets" label={m.summaryScreen.seeBudgets} kind="secondary" />
    </Screen>
  );
}

/** Two people's part of the month: name · %, amount, and a blue / coral bar with a 2 px gap. */
function SplitCard(props: { title: string; meName: string; partnerName: string; mine: number; theirs: number; minePct: number; theirsPct: number; fmt: (minor: number) => string; note?: string }) {
  const { color, type } = useTheme();
  const styles = useStyles();
  const { title, meName, partnerName, mine, theirs, minePct, theirsPct, fmt, note } = props;
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      <View style={styles.split} aria-hidden>
        {mine > 0 && <View style={{ flex: mine, backgroundColor: color.me }} />}
        {theirs > 0 && <View style={{ flex: theirs, backgroundColor: color.partner }} />}
      </View>
      <View style={{ flexDirection: 'row', gap: space[4] }}>
        <Person dot={color.me} label={`${meName} · ${minePct}%`} amount={fmt(mine)} />
        <Person dot={color.partner} label={`${partnerName} · ${theirsPct}%`} amount={fmt(theirs)} />
      </View>
      {note && <Text style={[type.body, { color: color.textSecondary, fontSize: 15 }]}>{note}</Text>}
    </View>
  );
}

function Person({ dot, label, amount }: { dot: string; label: string; amount: string }) {
  const { color, type } = useTheme();
  const styles = useStyles();
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <View style={[styles.dot, { backgroundColor: dot }]} />
        <Text style={[type.body, { color: color.textSecondary, fontSize: 15 }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text style={[type.row, styles.tabular, { fontFamily: font.bodyBold, fontSize: 17 }]}>{amount}</Text>
    </View>
  );
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  hero: { backgroundColor: color.hero, borderRadius: radius.cardLarge, paddingHorizontal: space[4], paddingTop: space[4], paddingBottom: 14, gap: 2 },
  card: { backgroundColor: color.surface, borderRadius: radius.cardLarge, padding: space[4], gap: space[3] },
  personal: { backgroundColor: color.surface3 },
  cardTitle: { ...type.row, fontFamily: font.bodySemi, fontSize: 16 },
  sectionTitle: { ...type.row, fontFamily: font.bodySemi, fontSize: 16, marginBottom: -space[1] },
  list: { backgroundColor: color.surface, borderRadius: radius.card, paddingHorizontal: space[4], paddingVertical: space[1] },
  categoryItem: { gap: space[2], paddingVertical: space[3] },
  divider: { borderTopWidth: 1, borderTopColor: color.line },
  tabular: { fontVariant: ['tabular-nums'] },
  categoryRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  tile: { width: 36, height: 36, borderRadius: radius.tile, alignItems: 'center', justifyContent: 'center' },
  amount: { fontFamily: font.bodyBold, minWidth: 96, textAlign: 'right' },
  // The bar starts under the name, past the 36 px tile and its 12 px gap.
  track: { height: 6, borderRadius: 3, backgroundColor: color.surface2, marginLeft: 48, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  split: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 2, backgroundColor: color.line },
  dot: { width: 10, height: 10, borderRadius: 5 },
  empty: { alignItems: 'center', gap: space[1], paddingVertical: space[6], paddingHorizontal: space[5] },
}));
