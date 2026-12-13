import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useBudgets } from '@/api/budgets';
import { coupleKey, expenseKeys, useCouple, useExpenses } from '@/api/expenses';
import { usePlan } from '@/api/plan';
import { dailySpend } from '@/lib/activity';
import { budgetAlert, daysLeftInMonth, daysLeftLabel, monthBudget } from '@/lib/budgets';
import { addDays, dayOfMonth, isoDate, monthOf, shiftMonth } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { canUseFeature } from '@/lib/plans';
import { chartRange, defaultDay, monthSummary, sharedCountLabel, type ChartPeriod } from '@/lib/summary';
import { Avatar } from '@/ui/Avatar';
import { Icon } from '@/ui/Icon';
import { Miti } from '@/ui/Miti';
import { PeriodNav } from '@/ui/PeriodNav';
import { PressScale } from '@/ui/Press';
import { openPaywall } from '@/ui/Premium';
import { ProfileButton } from '@/ui/ProfileButton';
import { Pending, Screen } from '@/ui/Screen';
import { font, space, touch } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

// 11 · Resumen (V3-Resumen): the month under ‹ › with its count and total; the dark card with Semana / Mes, the total
// spent together, who paid it and a bar per day (tap one, or step with ‹ ›, to see that day; its line opens it in
// Movimientos); the budget that's closest to its limit; En qué se fue; Quién puso qué; and personal spending apart.
export default function Summary() {
  const { m, d } = useI18n();
  const { color, type, categories } = useTheme();
  const styles = useStyles();
  const client = useQueryClient();
  const couple = useCouple();
  const expenses = useExpenses();
  const budgets = useBudgets();
  const today = new Date();
  const thisMonth = monthOf(isoDate(today));
  const [month, setMonth] = useState(thisMonth);
  const [period, setPeriod] = useState<ChartPeriod>('month');
  const [day, setDay] = useState(() => defaultDay(thisMonth, today));

  const me = couple.data?.me;
  const summary = useMemo(() => (expenses.data && me ? monthSummary(expenses.data, month, me.id) : null), [expenses.data, me, month]);
  const range = chartRange(period, month, day);
  const days = useMemo(() => (expenses.data && me ? dailySpend(expenses.data, range.start, range.end, me.id) : []), [expenses.data, me, range.start, range.end]);

  if (!summary || !couple.data || !expenses.data) {
    return (
      <Screen title={m.summaryScreen.title} action={<HeaderActions />}>
        <Pending failed={couple.isError || expenses.isError} onRetry={() => [coupleKey, expenseKeys.all].forEach((queryKey) => client.invalidateQueries({ queryKey }))} />
      </Screen>
    );
  }

  const { partner, currency } = couple.data;
  const fmt = (minor: number) => formatMoney(minor, currency);
  const goToMonth = (next: string) => {
    setMonth(next);
    setDay(defaultDay(next, today, expenses.data.filter((e) => e.splitMode !== 'personal').map((e) => e.spentOn)));
  };
  const monthTitle =
    month === thisMonth ? m.budgetsScreen.monthHeader(d.monthName(today), daysLeftLabel(daysLeftInMonth(today), m)) : d.monthLabel(month);

  // ─── The chart's window ───
  const mineTotal = days.reduce((s, x) => s + x.mineMinor, 0);
  const theirsTotal = days.reduce((s, x) => s + x.theirsMinor, 0);
  const rangeCount = expenses.data.filter((e) => e.splitMode !== 'personal' && e.spentOn >= range.start && e.spentOn <= range.end).length;
  const rangeText = period === 'month' ? d.monthLabel(month).toLowerCase() : `${d.shortDate(range.start)} – ${d.shortDate(range.end)}`;
  const max = Math.max(...days.map((x) => x.mineMinor + x.theirsMinor), 1);
  const picked = days.find((x) => x.date === day);
  const pickedTotal = picked ? picked.mineMinor + picked.theirsMinor : 0;
  const pickedWho = !picked || pickedTotal === 0 ? m.summaryScreen.noSpending : picked.mineMinor && picked.theirsMinor ? m.summaryScreen.paidBoth : m.summaryScreen.paidBy(picked.mineMinor ? couple.data.me.name : partner.name);
  const pickedLine = `${d.shortDate(day)} · ${pickedWho}`;
  // Month: stay inside it. Week: the week follows the day.
  const first = `${month}-01`;
  const last = addDays(`${shiftMonth(month, 1)}-01`, -1);
  const canBack = period === 'week' || day > first;
  const canForward = day < isoDate(today) && (period === 'week' || day < last);
  const step = (n: number) => {
    const next = addDays(day, n);
    setDay(next);
    if (period === 'week' && monthOf(next) !== month) setMonth(monthOf(next));
  };

  // ─── The month ───
  const budget = budgets.data ? monthBudget(expenses.data, budgets.data, month, currency, m) : null;
  const alert = budget ? budgetAlert(budget) : null;
  const overShare = summary.paid.mineMinor - summary.share.mineMinor;
  const signed = (n: number) => (n > 0 ? `+${fmt(n)}` : n < 0 ? `−${fmt(n)}` : fmt(0));

  return (
    <Screen title={m.summaryScreen.title} action={<HeaderActions />}>
      <PeriodNav
        title={monthTitle}
        subtitle={m.summaryScreen.monthSub(sharedCountLabel(summary.sharedCount, m), fmt(summary.sharedTotalMinor))}
        onPrevious={() => goToMonth(shiftMonth(month, -1))}
        onNext={() => goToMonth(shiftMonth(month, 1))}
        nextDisabled={month >= thisMonth}
      />

      {summary.sharedCount === 0 ? (
        <View style={styles.empty}>
          <Miti size={72} face="dormido" animated />
          <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 18, textAlign: 'center', marginTop: space[2] }]}>{m.summaryScreen.emptyTitle(d.monthNameOf(month))}</Text>
          <Text style={[type.body, { color: color.textSecondary, textAlign: 'center', fontSize: 14 }]}>
            {month >= thisMonth ? m.summaryScreen.emptyNow : m.summaryScreen.emptyPast}
          </Text>
          {month < thisMonth && (
            <PressScale accessibilityRole="button" onPress={() => goToMonth(thisMonth)} style={styles.backTo}>
              <Text style={[type.label, { fontSize: 14, fontFamily: font.bodyBold, color: color.onPrimary }]}>{m.summaryScreen.backTo(d.monthNameOf(thisMonth))}</Text>
            </PressScale>
          )}
        </View>
      ) : (
        <>
          {/* v3: the screen's one hero card. */}
          <View style={styles.hero}>
            <View style={styles.heroTop}>
              <View style={styles.tabs} accessibilityRole="tablist" accessibilityLabel={m.summaryScreen.periodA11y}>
                {(['week', 'month'] as const).map((p) => (
                  <Pressable
                    key={p}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: period === p }}
                    onPress={() => setPeriod(p)}
                    hitSlop={{ top: 7, bottom: 7 }}
                    style={[styles.tab, period === p && { backgroundColor: color.onHero }]}
                  >
                    <Text style={[styles.tabText, { color: period === p ? color.hero : color.onInk }]}>{p === 'week' ? m.summaryScreen.week : m.summaryScreen.month}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={[type.meta, { color: color.onInk }]}>{rangeText}</Text>
            </View>
            <Text style={[styles.heroLabel, { marginTop: space[3] }]}>{m.summaryScreen.together(rangeCount)}</Text>
            <Text style={styles.total} adjustsFontSizeToFit numberOfLines={1}>
              {fmt(mineTotal + theirsTotal)}
            </Text>
            <View style={styles.legend}>
              <Legend dot={color.me} text={`${couple.data.me.name} ${fmt(mineTotal)}`} />
              <Legend dot={color.partner} text={`${partner.name} ${fmt(theirsTotal)}`} />
            </View>

            <View
              style={[styles.chart, { gap: period === 'month' ? 3 : 10 }]}
              accessible
              accessibilityRole="image"
              accessibilityLabel={m.summaryScreen.chartA11y(rangeText, couple.data.me.name, fmt(mineTotal), partner.name, fmt(theirsTotal))}
            >
              {days.map((x) => {
                const r = period === 'month' ? 2 : 6;
                const h = (n: number) => (n / max) * 112;
                return (
                  <Pressable key={x.date} accessible={false} focusable={false} onPress={() => setDay(x.date)} style={[styles.col, { opacity: x.date === day ? 1 : 0.35 }]}>
                    {x.theirsMinor > 0 && <View style={{ height: h(x.theirsMinor), backgroundColor: color.partner, borderTopLeftRadius: r, borderTopRightRadius: r }} />}
                    {x.mineMinor > 0 && <View style={{ height: h(x.mineMinor), backgroundColor: color.me, borderTopLeftRadius: x.theirsMinor ? 0 : r, borderTopRightRadius: x.theirsMinor ? 0 : r }} />}
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.axis} aria-hidden>
              {period === 'month'
                ? [1, 8, 15, 22, dayOfMonth(last)].map((n) => (
                    <Text key={n} style={styles.axisText}>
                      {n}
                    </Text>
                  ))
                : d.weekdayInitials.map((w, i) => (
                    <Text key={i} style={[styles.axisText, { width: 14, textAlign: 'center' }]}>
                      {w}
                    </Text>
                  ))}
            </View>

            <View style={styles.stepper}>
              <PressScale accessibilityRole="button" accessibilityLabel={m.summaryScreen.dayPrevious} accessibilityState={{ disabled: !canBack }} disabled={!canBack} onPress={() => step(-1)} style={[styles.stepButton, !canBack && { opacity: 0.4 }]}>
                <Icon name="back" size={18} color={color.onHero} />
              </PressScale>
              <PressScale
                accessibilityRole="link"
                accessibilityLabel={m.summaryScreen.dayA11y(pickedLine, fmt(pickedTotal))}
                accessibilityLiveRegion="polite"
                onPress={() => router.navigate({ pathname: '/activity', params: { day } })}
                scaleTo={0.98}
                style={styles.dayLine}
              >
                <Text style={[type.label, { fontFamily: font.body, color: color.onInk, flexShrink: 1 }]} numberOfLines={1}>
                  {pickedLine} ›
                </Text>
                <Text style={styles.dayAmount}>{fmt(pickedTotal)}</Text>
              </PressScale>
              <PressScale accessibilityRole="button" accessibilityLabel={m.summaryScreen.dayNext} accessibilityState={{ disabled: !canForward }} disabled={!canForward} onPress={() => step(1)} style={[styles.stepButton, !canForward && { opacity: 0.4 }]}>
                <Icon name="forward" size={18} color={color.onHero} />
              </PressScale>
            </View>
          </View>

          {alert && (
            <View style={styles.alert}>
              <Icon name="gauge" size={26} color={alert.over ? color.negative : color.warningText} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 14 }]}>
                  {alert.over ? m.summaryScreen.alertOver(categories[alert.category].name) : m.summaryScreen.alertNear(categories[alert.category].name, alert.pct)}
                </Text>
                <Text style={[type.label, { fontFamily: font.body, color: color.textSecondary }]}>{m.summaryScreen.alertLine(m.ui.amountOf(fmt(alert.spentMinor), fmt(alert.limitMinor)))}</Text>
              </View>
              <RoundArrow label={m.summaryScreen.seeBudgets} onPress={() => router.push('/budgets')} />
            </View>
          )}

          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {m.summaryScreen.byCategory}
            </Text>
            <Pressable accessibilityRole="link" onPress={() => router.push('/budgets')} style={styles.link}>
              <Text style={[type.label, { fontSize: 14, textDecorationLine: 'underline' }]}>{m.summaryScreen.budgetsLink}</Text>
            </Pressable>
          </View>
          <View style={styles.list}>
            {summary.byCategory.map((c, i) => {
              const cat = categories[c.category];
              return (
                <View key={c.category} style={[styles.categoryItem, i > 0 && styles.divider]} accessible accessibilityLabel={m.summaryScreen.categoryA11y(cat.name, fmt(c.totalMinor), c.pct)}>
                  <View style={styles.categoryRow}>
                    <View style={[styles.dot, { backgroundColor: cat.color }]} />
                    <Text style={[type.row, { flex: 1, fontFamily: font.bodyBold, fontSize: 15 }]} numberOfLines={1}>
                      {cat.name}
                    </Text>
                    <Text style={[type.meta, styles.tabular, { color: color.textSecondary, fontSize: 13 }]}>{c.pct} %</Text>
                    <Text style={[type.row, styles.tabular, styles.amount]}>{fmt(c.totalMinor)}</Text>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${c.pct}%` }]} />
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>{m.summaryScreen.whoPutWhat}</Text>
            <View style={styles.split} aria-hidden>
              {summary.paid.mineMinor > 0 && <View style={{ flex: summary.paid.mineMinor, backgroundColor: color.me }} />}
              {summary.paid.theirsMinor > 0 && <View style={{ flex: summary.paid.theirsMinor, backgroundColor: color.partner }} />}
            </View>
            {[
              { person: couple.data.me, isMe: true, paid: summary.paid.mineMinor, share: summary.share.mineMinor, diff: overShare },
              { person: partner, isMe: false, paid: summary.paid.theirsMinor, share: summary.share.theirsMinor, diff: -overShare },
            ].map((p, i) => (
              <View
                key={p.isMe ? 'me' : 'partner'}
                style={[styles.person, i === 0 && styles.personLine]}
                accessible
                accessibilityLabel={m.summaryScreen.personA11y(p.person.name, fmt(p.paid), fmt(p.share), signed(p.diff))}
              >
                <Avatar name={p.person.name} isMe={p.isMe} avatar={p.person.avatar} size={38} />
                <View style={{ flex: 1 }}>
                  <Text style={[type.label, { fontFamily: font.body, color: color.textSecondary }]}>{m.summaryScreen.paid(p.person.name)}</Text>
                  <Text style={[styles.personAmount, styles.tabular]}>{fmt(p.paid)}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={[type.meta, { color: color.textSecondary }]}>{m.summaryScreen.share(fmt(p.share))}</Text>
                  <View style={[styles.diff, p.diff > 0 && { backgroundColor: color.ink }]}>
                    <Text style={[styles.diffText, styles.tabular, { color: p.diff > 0 ? color.onPrimary : color.ink }]}>{signed(p.diff)}</Text>
                  </View>
                </View>
              </View>
            ))}
            <Text style={styles.note}>
              {overShare === 0 ? m.summaryScreen.exactShares : overShare > 0 ? m.summaryScreen.owesYou(fmt(overShare), partner.name) : m.summaryScreen.youOwe(fmt(-overShare), partner.name)}
            </Text>
          </View>
        </>
      )}

      {/* v3: personal spending sits apart, on the darker cream: it never enters the balance. */}
      {(summary.sharedCount > 0 || summary.personal.count > 0) && (
        <PressScale accessibilityRole="link" accessibilityLabel={m.summaryScreen.personalA11y(fmt(summary.personal.totalMinor))} onPress={() => router.navigate('/activity')} scaleTo={0.98} style={styles.personal}>
          <View style={{ flex: 1 }}>
            <Text style={[type.label, { fontFamily: font.body, color: color.textSecondary }]}>{m.summaryScreen.personal}</Text>
            <Text style={[styles.personAmount, styles.tabular, { marginTop: 2 }]}>{fmt(summary.personal.totalMinor)}</Text>
          </View>
          <View style={styles.arrow} aria-hidden>
            <Icon name="forward" size={16} color={color.onPrimary} />
          </View>
        </PressScale>
      )}
    </Screen>
  );
}

/** Exportar (Premium: on Free it opens the paywall and says so) and your avatar. */
function HeaderActions() {
  const { m } = useI18n();
  const { color } = useTheme();
  const styles = useStyles();
  const { gate } = usePlan();
  const open = canUseFeature(gate, 'export');
  const t = m.capture.home;
  return (
    <View style={styles.actions}>
      <PressScale accessibilityRole="button" accessibilityLabel={open ? t.exportLabel : t.exportA11y} onPress={() => (open ? router.push('/export') : openPaywall('export'))} style={styles.round}>
        <Icon name="share" size={18} color={color.ink} />
      </PressScale>
      <ProfileButton />
    </View>
  );
}

function RoundArrow({ label, onPress }: { label: string; onPress: () => void }) {
  const { color } = useTheme();
  const styles = useStyles();
  return (
    <PressScale accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[styles.arrow, { width: touch, height: touch, borderRadius: touch / 2 }]}>
      <Icon name="forward" size={16} color={color.onPrimary} />
    </PressScale>
  );
}

function Legend({ dot, text }: { dot: string; text: string }) {
  const styles = useStyles();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={[styles.legendDot, { backgroundColor: dot }]} />
      <Text style={styles.legendText}>{text}</Text>
    </View>
  );
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  actions: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  round: { width: touch, height: touch, borderRadius: touch / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  tabular: { fontVariant: ['tabular-nums'] },
  hero: { backgroundColor: color.hero, borderRadius: 26, paddingHorizontal: space[4], paddingTop: space[4], paddingBottom: 14 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[2] },
  tabs: { height: 36, padding: 3, borderRadius: 18, backgroundColor: color.heroRaised, flexDirection: 'row', gap: 2 },
  tab: { height: 30, paddingHorizontal: 14, borderRadius: 15, justifyContent: 'center' },
  tabText: { fontFamily: font.bodySemi, fontSize: 13 },
  heroLabel: { ...type.label, fontFamily: font.body, color: color.onInk },
  total: { fontFamily: font.display, fontSize: 36, lineHeight: 40, color: color.onHero, fontVariant: ['tabular-nums'] },
  legend: { flexDirection: 'row', gap: 14, marginTop: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { ...type.meta, color: color.onInk, fontVariant: ['tabular-nums'] },
  chart: { marginTop: 14, height: 116, flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: color.heroLine },
  col: { flex: 1, height: 116, justifyContent: 'flex-end' },
  axis: { marginTop: 6, flexDirection: 'row', justifyContent: 'space-between' },
  axisText: { ...type.meta, fontSize: 11, color: color.onInkMuted, fontVariant: ['tabular-nums'] },
  stepper: { marginTop: 10, flexDirection: 'row', gap: 6 },
  stepButton: { width: touch, minHeight: touch, borderRadius: 14, backgroundColor: color.heroRaised, alignItems: 'center', justifyContent: 'center' },
  dayLine: { flex: 1, minWidth: 0, minHeight: touch, borderRadius: 14, backgroundColor: color.heroRaised, paddingHorizontal: space[3], flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[2] },
  dayAmount: { fontFamily: font.bodyBold, fontSize: 15, color: color.onHero, fontVariant: ['tabular-nums'] },
  alert: { backgroundColor: color.surface, borderRadius: 22, paddingVertical: space[3], paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: space[3] },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: -space[2] },
  sectionTitle: { ...type.row, fontFamily: font.bodySemi, fontSize: 16 },
  link: { minHeight: touch, justifyContent: 'center', paddingHorizontal: 2 },
  list: { backgroundColor: color.surface, borderRadius: 22, paddingHorizontal: space[4], paddingVertical: space[1] },
  categoryItem: { gap: space[2], paddingVertical: space[3] },
  divider: { borderTopWidth: 1, borderTopColor: color.line },
  categoryRow: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  dot: { width: 10, height: 10, borderRadius: 5 },
  amount: { fontFamily: font.bodySemi, minWidth: 88, textAlign: 'right' },
  // The share of the month's shared total, in ink (the % beside it says the same in words).
  track: { height: 6, borderRadius: 3, backgroundColor: color.surface2, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: color.ink },
  card: { backgroundColor: color.surface, borderRadius: 26, paddingTop: space[4], paddingBottom: 14, paddingLeft: space[5], paddingRight: space[4], gap: 10 },
  cardTitle: { ...type.row, fontFamily: font.bodySemi, fontSize: 16 },
  split: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 2, backgroundColor: color.line },
  person: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingBottom: 10 },
  personLine: { borderBottomWidth: 1, borderBottomColor: color.line },
  personAmount: { fontFamily: font.bodySemi, fontSize: 20, color: color.ink },
  diff: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: color.surface2 },
  diffText: { fontFamily: font.bodySemi, fontSize: 13 },
  note: { ...type.label, fontFamily: font.body, lineHeight: 18, color: color.textSecondary, padding: space[3], paddingVertical: 10, borderRadius: 14, backgroundColor: color.surface2 },
  personal: { backgroundColor: color.surface3, borderRadius: 26, paddingVertical: 14, paddingLeft: space[5], paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: space[3] },
  arrow: { width: 36, height: 36, borderRadius: 18, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: space[1], paddingVertical: 40, paddingHorizontal: space[5] },
  backTo: { marginTop: space[3], minHeight: touch, paddingHorizontal: 18, borderRadius: touch / 2, backgroundColor: color.ink, justifyContent: 'center' },
}));
