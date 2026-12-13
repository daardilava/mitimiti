import { useQueryClient } from '@tanstack/react-query';
import { Link, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { balanceKeys, useMyBalance, useSettlements, type Settlement } from '@/api/balance';
import { useBudgets } from '@/api/budgets';
import { useHousehold, useRegenerateJoinCode } from '@/api/household';
import { coupleKey, expenseKeys, useCouple, useExpenses, type Couple, type Expense } from '@/api/expenses';
import { balanceBasis, balanceHeadline, lastPaymentLine, monthSpend, sharedCount } from '@/lib/balance';
import { addDays, isoDate, monthOf } from '@/lib/dates';
import { inviteCodeExpired } from '@/lib/joinCode';
import { budgetStatus, monthBudget, type BudgetTone } from '@/lib/budgets';
import { formatMoney, type Currency } from '@/lib/money';
import { ExpenseRow } from '@/ui/ExpenseRow';
import { NavButton, Pending, Screen } from '@/ui/Screen';
import { Icon } from '@/ui/Icon';
import { Miti, MitiWaiting } from '@/ui/Miti';
import { PressScale } from '@/ui/Press';
import { ProfileButton } from '@/ui/ProfileButton';
import { ProgressBar } from '@/ui/ProgressBar';
import { QuickActions } from '@/ui/QuickActions';
import { font, radius, space, touch, type Palette } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

const RECENT = 4;

// 05 · Inicio (V3-Inicio, V3-AMano, V3-Gratis, V3-Esperando). Until the partner joins: a greeting, the invite card with
// Miti a medias, the first steps and the recent expenses. Then the stack (the balance, this month's shared spending by
// who paid, the month's budget tucked under it), Escanear · Dictar · Exportar, and the latest expenses on the hero card.
// v3 puts a goal (Metas) third in the stack; until Metas exists the budget takes that place.
export default function Home() {
  const { m, d } = useI18n();
  const { color } = useTheme();
  const styles = useStyles();
  const client = useQueryClient();
  const couple = useCouple();
  const expenses = useExpenses();
  const balance = useMyBalance();
  const settlements = useSettlements();

  const queries = [couple, expenses, balance, settlements];
  const failed = queries.some((q) => q.isError);
  const today = new Date();

  if (!couple.data || !expenses.data || balance.data === undefined || !settlements.data) {
    return (
      <Screen title={m.home.title} action={<ProfileButton />}>
        <Pending
          failed={failed}
          onRetry={() => [coupleKey, expenseKeys.all, balanceKeys.balance, balanceKeys.settlements].forEach((queryKey) => client.invalidateQueries({ queryKey }))}
        />
      </Screen>
    );
  }

  const { me, partner, currency } = couple.data;
  const net = balance.data;
  const headline = balanceHeadline(net, partner.name, m);
  const month = monthSpend(expenses.data, monthOf(isoDate(today)), me.id);
  const recent = expenses.data.slice(0, RECENT);
  const fmt = (minor: number) => formatMoney(minor, currency);

  const paidSum = month.byMeMinor + month.byPartnerMinor;
  const basis = balanceBasis(sharedCount(expenses.data), settlements.data.length, m);
  const monthName = d.monthName(today);

  if (!couple.data.partnerJoined) {
    return <WaitingHome couple={couple.data} expenses={expenses.data} />;
  }

  const mePct = paidSum > 0 ? Math.round((month.byMeMinor / paidSum) * 100) : 0;
  const lastPayment = settlements.data[0];

  return (
    <Screen
      title={m.home.title}
      header={
        <View style={styles.header}>
          <Miti size={40} animated />
          <View style={{ flex: 1 }}>
            <Text style={styles.logo} aria-hidden>
              <Text style={{ color: color.logoMe }}>Miti</Text>
              <Text style={{ color: color.logoPartner }}>Miti</Text>
            </Text>
            <Text style={styles.names} accessibilityRole="header" numberOfLines={1}>
              {me.name} y {partner.name}
            </Text>
          </View>
        </View>
      }
      action={<ProfileButton />}
    >
      {/* Inicio's stack (DESIGN_V3.md §4): the balance on top, this month's spending tucked 26 px under it, the
          budget 22 px under that. */}
      <View>
        {net !== 0 ? (
          <View style={styles.owe}>
            <View accessible accessibilityLabel={`${headline} ${fmt(net)}. ${basis}`}>
              <Text style={styles.oweHeadline}>{headline}</Text>
              <Text style={styles.oweFigure} adjustsFontSizeToFit numberOfLines={1}>
                {fmt(net)}
              </Text>
              <Text style={styles.oweBasis}>{basis}</Text>
            </View>
            <Link href="/settle" asChild>
              <PressScale accessibilityRole="button" accessibilityLabel={m.home.settle} style={styles.settle}>
                <Text style={styles.settleText}>{m.home.settle}</Text>
                <Icon name="forward" size={16} color={color.onHero} />
              </PressScale>
            </Link>
          </View>
        ) : (
          <EvenCard couple={couple.data} lastPayment={lastPayment} basis={basis} today={today} />
        )}

        <Link href="/summary" asChild>
          <PressScale
            accessibilityRole="button"
            accessibilityLabel={m.home.spentA11y(monthName, fmt(month.totalMinor), me.name, mePct, partner.name, 100 - mePct)}
            scaleTo={0.98}
            style={styles.spent}
          >
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text style={styles.spentLabel} numberOfLines={1}>
                {m.home.spentShort(monthName)}
              </Text>
              <Text style={styles.spentFigure} numberOfLines={1} adjustsFontSizeToFit>
                {fmt(month.totalMinor)}
              </Text>
            </View>
            {paidSum > 0 && (
              <View style={styles.shares} aria-hidden>
                <View style={styles.shareLabels}>
                  <Text style={styles.shareText}>{m.home.share(me.name.charAt(0).toUpperCase(), mePct)}</Text>
                  <Text style={styles.shareText}>{m.home.share(partner.name.charAt(0).toUpperCase(), 100 - mePct)}</Text>
                </View>
                <View style={styles.shareBar}>
                  <View style={{ flex: month.byMeMinor, backgroundColor: color.me }} />
                  <View style={{ flex: month.byPartnerMinor, backgroundColor: color.partner }} />
                </View>
              </View>
            )}
            <RoundArrow />
          </PressScale>
        </Link>

        <BudgetCard expenses={expenses.data} month={monthOf(isoDate(today))} currency={currency} />
      </View>

      <QuickActions />

      {/* The screen's one hero card. */}
      <View style={styles.recent}>
        <View style={styles.recentTop}>
          <Text style={styles.recentTitle} accessibilityRole="header">
            {m.home.recent}
          </Text>
          {expenses.data.length > RECENT && (
            <Link href="/activity" asChild>
              <PressScale accessibilityRole="link" accessibilityLabel={m.home.seeAll} style={styles.seeAll}>
                <Text style={styles.seeAllText}>{m.home.seeAll}</Text>
                <Icon name="forward" size={14} color={color.onInk} />
              </PressScale>
            </Link>
          )}
        </View>
        {recent.length > 0 ? (
          recent.map((e, i) => (
            <View key={e.id} style={i > 0 ? styles.divider : undefined}>
              <ExpenseRow expense={e} couple={couple.data} onHero />
            </View>
          ))
        ) : (
          <Text style={styles.recentEmpty}>{m.home.noExpenses}</Text>
        )}
      </View>
    </Screen>
  );
}

/** The 36 px ink circle with an arrow at the end of a stacked card: the whole card opens somewhere. */
function RoundArrow() {
  const { color } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.roundArrow} aria-hidden>
      <Icon name="forward" size={16} color={color.onPrimary} />
    </View>
  );
}

/**
 * «Están a mano» (V3-AMano): settled is said in words with Miti feliz on a neutral card (D3), with the last payment
 * from your side and «Ver el pago» (Movimientos). Before any payment it says what the balance is made of instead.
 */
function EvenCard({ couple, lastPayment, basis, today }: { couple: Couple; lastPayment: Settlement | undefined; basis: string; today: Date }) {
  const { m, d } = useI18n();
  const styles = useStyles();
  const todayIso = isoDate(today);
  const when = (iso: string) => (iso === todayIso ? m.home.even.today : iso === addDays(todayIso, -1) ? m.home.even.yesterday : m.home.even.on(d.shortDate(iso)));
  const line = lastPayment
    ? `${lastPaymentLine(lastPayment, couple.me.id, couple.partner.name, couple.currency, when(lastPayment.paidOn), m)} ${m.home.even.nobodyOwes}`
    : basis;

  return (
    <View style={styles.even}>
      <Miti size={72} face="feliz" animated />
      <View style={{ flex: 1, gap: 6 }}>
        <View accessible accessibilityLabel={`${m.balance.even}. ${line}`} style={{ gap: 6 }}>
          <Text style={styles.evenTitle}>{m.balance.even}</Text>
          <Text style={styles.evenBasis}>{line}</Text>
        </View>
        {lastPayment && (
          <Link href="/activity" asChild>
            <PressScale accessibilityRole="button" accessibilityLabel={m.home.even.seePayment} style={styles.seePayment}>
              <Text style={styles.seePaymentText}>{m.home.even.seePayment}</Text>
            </PressScale>
          </Link>
        )}
      </View>
    </View>
  );
}

/**
 * Inicio while the partner hasn't joined (V3-Esperando): a greeting instead of the couple's names, the invite card,
 * the first steps (account, first expense, the partner joins) and the expenses so far. No balance yet: it needs two.
 */
function WaitingHome({ couple, expenses }: { couple: Couple; expenses: Expense[] }) {
  const { m } = useI18n();
  const { color } = useTheme();
  const styles = useStyles();
  const w = m.home.waiting;
  const steps = [
    { label: w.account, done: true },
    { label: w.firstExpense, done: expenses.length > 0 },
    { label: w.partnerJoins(couple.partner.name), done: false },
  ];
  const done = steps.filter((s) => s.done).length;

  return (
    <Screen
      title={m.home.title}
      header={
        <View style={{ flex: 1 }}>
          <Text style={styles.hello}>{w.hello(couple.me.name)}</Text>
          <Text style={styles.waitingTitle} accessibilityRole="header">
            {w.title}
          </Text>
        </View>
      }
      action={<ProfileButton />}
    >
      <InviteCard partnerName={couple.partner.name} />

      <View style={styles.card}>
        <View style={styles.cardTitle}>
          <Text style={styles.cardHeading} accessibilityRole="header">
            {w.steps}
          </Text>
          <Text style={styles.stepsCount}>{w.stepsCount(done, steps.length)}</Text>
        </View>
        <View accessibilityRole="progressbar" accessibilityLabel={w.stepsA11y(done, steps.length)} accessibilityValue={{ min: 0, max: steps.length, now: done }}>
          <ProgressBar segments={[{ value: (done - 0.5) / steps.length, color: color.me }, { value: 0.5 / steps.length, color: color.partner }]} />
        </View>
        <View>
          {steps.map((s, i) => (
            <View key={s.label} style={[styles.step, i > 0 && styles.stepLine]} accessible accessibilityLabel={`${s.label}, ${s.done ? w.done : w.pending}`}>
              {s.done ? (
                <View style={styles.stepDone}>
                  <Icon name="check" size={14} color={color.onMeAvatar} />
                </View>
              ) : (
                <View style={styles.stepOpen} />
              )}
              <Text style={[styles.stepText, s.done && styles.stepTextDone]}>{s.label}</Text>
              {!s.done && <Text style={styles.stepPending}>{w.pending}</Text>}
            </View>
          ))}
        </View>
      </View>

      <View style={{ gap: space[2] }}>
        <Text style={styles.cardHeading} accessibilityRole="header">
          {w.recent}
        </Text>
        <View style={styles.listCard}>
          {expenses.length > 0 ? (
            expenses.slice(0, RECENT).map((e, i) => (
              <View key={e.id} style={i > 0 ? styles.listDivider : undefined}>
                <ExpenseRow expense={e} couple={couple} />
              </View>
            ))
          ) : (
            <Text style={[styles.muted, { paddingVertical: space[3] }]}>{m.home.noExpenses}</Text>
          )}
        </View>
      </View>
    </Screen>
  );
}

/**
 * The partner hasn't joined yet: the app is only half useful until they do. Shows the live code and opens Invitar a la
 * pareja to send it; an expired code is replaced with one tap (a new 30-day code) on the way there. Hidden while the
 * household loads; it goes away by itself once the partner joins (the couple refetches).
 */
function InviteCard({ partnerName }: { partnerName: string }) {
  const { m, d } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const household = useHousehold();
  const regenerate = useRegenerateJoinCode();
  if (!household.data) return null;

  const { joinCode, joinCodeExpiresAt } = household.data;
  const expired = inviteCodeExpired(joinCode, joinCodeExpiresAt);
  const until = joinCodeExpiresAt ? d.shortDate(isoDate(new Date(joinCodeExpiresAt))) : null;
  const renew = () => regenerate.mutate(undefined, { onSuccess: () => router.push('/invite') });

  return (
    <View style={styles.inviteCard}>
      <View style={styles.inviteTop}>
        <MitiWaiting size={76} animated />
        <View style={{ flex: 1, minWidth: 0, gap: space[1] }}>
          <Text style={styles.inviteTitle} accessibilityRole="header">
            {m.home.invite.title(partnerName)}
          </Text>
          <Text style={[styles.muted, { fontSize: 13, lineHeight: 19 }]}>
            {expired ? m.home.invite.expired(partnerName) : m.home.invite.active(partnerName, joinCode ?? '', until)}
          </Text>
        </View>
      </View>
      {expired ? (
        <>
          <NavButton label={m.home.invite.renew} onPress={renew} loading={regenerate.isPending} />
          {regenerate.isError && <Text style={[type.label, { color: color.negative }]}>{m.invite.regenerateFailed}</Text>}
        </>
      ) : (
        <NavButton href="/invite" label={m.home.invite.send} />
      )}
    </View>
  );
}

const budgetBar = (c: Palette): Record<BudgetTone, string> => ({ ok: c.positive, warning: c.warning, over: c.negative, none: c.line });

/**
 * The third card of the stack, tucked 22 px under «Gastado juntos» (v3 puts a goal here until Metas exists): the
 * month's budget against its limits, or an invitation to set them; opens Presupuestos. Hidden while budgets load.
 */
function BudgetCard({ expenses, month, currency }: { expenses: Expense[]; month: string; currency: Currency }) {
  const { m } = useI18n();
  const { color } = useTheme();
  const styles = useStyles();
  const budgets = useBudgets();
  if (!budgets.data) return null;
  const b = monthBudget(expenses, budgets.data, month, currency, m);
  const fmt = (n: number) => formatMoney(n, currency);
  const status = budgetStatus(b.spentMinor, b.totalLimitMinor, currency, m);
  const set = b.totalLimitMinor > 0;

  return (
    <Link href="/budgets" asChild>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={set ? m.home.budgetA11y(b.pct, m.ui.amountOf(fmt(b.spentMinor), fmt(b.totalLimitMinor)), status.text) : m.home.budgetSetUpA11y}
        scaleTo={0.98}
        style={styles.budget}
      >
        <View style={{ flex: 1, minWidth: 0, gap: space[2] }}>
          <View style={styles.budgetTop}>
            <Text style={styles.budgetLabel} numberOfLines={1}>
              {m.home.budgetTitle}
            </Text>
            {set && (
              <Text style={[styles.budgetLabel, styles.tabular, { flexShrink: 0 }]}>
                {m.ui.amountOf(fmt(b.spentMinor), fmt(b.totalLimitMinor))}
              </Text>
            )}
          </View>
          {set ? (
            <>
              <View style={styles.budgetTrack}>
                <View style={{ width: `${Math.min(b.spentMinor / b.totalLimitMinor, 1) * 100}%`, backgroundColor: budgetBar(color)[status.tone] }} />
              </View>
              {status.tone !== 'ok' && (
                // Amber text misses 4.5:1 on surface3: the warning is said in bold ink, the bar stays amber.
                <Text style={[styles.budgetLabel, { fontFamily: font.bodySemi, color: status.tone === 'over' ? color.negative : color.ink }]}>{status.text}</Text>
              )}
            </>
          ) : (
            <Text style={styles.budgetLabel}>{m.home.budgetSetUp}</Text>
          )}
        </View>
        <RoundArrow />
      </PressScale>
    </Link>
  );
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { fontFamily: font.brand, fontSize: 15, lineHeight: 18 },
  names: { fontFamily: font.bodySemi, fontSize: 20, lineHeight: 24, letterSpacing: -0.5, color: color.ink },
  hello: { fontFamily: font.body, fontSize: 13, color: color.textSecondary },
  waitingTitle: { fontFamily: font.bodyBold, fontSize: 20, lineHeight: 24, color: color.ink },
  tabular: { fontVariant: ['tabular-nums'] },
  muted: { ...type.body, fontSize: 14, lineHeight: 20, color: color.textSecondary },
  // Balance: large coral is kept for this card (text on coral is always onBrandCoral).
  owe: { zIndex: 3, backgroundColor: color.partner, borderRadius: radius.cardLarge, paddingVertical: 18, paddingRight: 18, paddingLeft: space[5] },
  oweHeadline: { fontFamily: font.bodySemi, fontSize: 14, color: color.onBrandCoral },
  oweFigure: { ...type.figureLarge, color: color.onBrandCoral, marginTop: space[1] },
  oweBasis: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: color.onBrandCoral, marginTop: 6 },
  settle: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: touch,
    marginTop: 14,
    paddingLeft: space[5],
    paddingRight: 18,
    borderRadius: touch / 2,
    backgroundColor: color.brandInk,
  },
  settleText: { fontFamily: font.bodySemi, fontSize: 15, color: color.onHero },
  even: {
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    padding: 18,
    borderRadius: radius.cardLarge,
    borderWidth: 1.5,
    borderColor: color.hero,
    backgroundColor: color.surface,
  },
  evenTitle: { fontFamily: font.display, fontSize: 28, lineHeight: 31, letterSpacing: -0.8, color: color.ink },
  evenBasis: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: color.textSecondary },
  seePayment: { alignSelf: 'flex-start', height: touch, justifyContent: 'center', paddingHorizontal: 18, borderRadius: touch / 2, backgroundColor: color.ink, marginTop: space[1] },
  seePaymentText: { fontFamily: font.bodySemi, fontSize: 15, color: color.onPrimary },
  // Tucked 26 px under the balance card; the extra top padding clears the part that hides behind it.
  spent: {
    zIndex: 2,
    marginTop: -26,
    paddingTop: 26 + 14,
    paddingBottom: 14,
    paddingLeft: space[5],
    paddingRight: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    backgroundColor: color.surface,
    borderBottomLeftRadius: radius.cardLarge,
    borderBottomRightRadius: radius.cardLarge,
  },
  spentLabel: { fontFamily: font.body, fontSize: 13, color: color.textTertiary },
  spentFigure: { ...type.figureMedium, fontFamily: font.bodySemi, fontSize: 26, lineHeight: 30 },
  shares: { width: 92, gap: 5 },
  shareLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  shareText: { fontFamily: font.body, fontSize: 12, color: color.textStrong2, fontVariant: ['tabular-nums'] },
  shareBar: { height: 8, flexDirection: 'row', gap: 2, borderRadius: 4, overflow: 'hidden' },
  roundArrow: { width: 36, height: 36, borderRadius: 18, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' },
  // Third card, tucked 22 px under «Gastado juntos», on the darker cream (surface3).
  budget: {
    zIndex: 1,
    marginTop: -22,
    paddingTop: 22 + 12,
    paddingBottom: 14,
    paddingLeft: space[5],
    paddingRight: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    backgroundColor: color.surface3,
    borderBottomLeftRadius: radius.cardLarge,
    borderBottomRightRadius: radius.cardLarge,
  },
  budgetTop: { flexDirection: 'row', justifyContent: 'space-between', gap: space[3] },
  budgetLabel: { fontFamily: font.body, fontSize: 13, color: color.textSecondary },
  budgetTrack: { height: 8, borderRadius: 4, backgroundColor: color.surface2, overflow: 'hidden', flexDirection: 'row' },
  card: { backgroundColor: color.surface, borderRadius: radius.card, padding: space[4], gap: space[3] },
  cardTitle: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  cardHeading: { ...type.row, fontSize: 15, fontFamily: font.bodyBold, flex: 1 },
  inviteCard: { backgroundColor: color.surface, borderRadius: radius.cardLarge, padding: 18, gap: 14 },
  inviteTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  inviteTitle: { fontFamily: font.bodyBold, fontSize: 19, lineHeight: 23, color: color.ink },
  stepsCount: { fontFamily: font.bodySemi, fontSize: 13, color: color.textSecondary },
  step: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: touch },
  stepLine: { borderTopWidth: 1, borderTopColor: color.line },
  stepDone: { width: 24, height: 24, borderRadius: 12, backgroundColor: color.meAvatar, alignItems: 'center', justifyContent: 'center' },
  stepOpen: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: color.iconOff },
  stepText: { flex: 1, fontFamily: font.bodyMedium, fontSize: 15, color: color.ink },
  stepTextDone: { color: color.textTertiary, textDecorationLine: 'line-through' },
  stepPending: { fontFamily: font.bodyBold, fontSize: 12, color: color.partnerText },
  listCard: { backgroundColor: color.surface, borderRadius: radius.card, paddingHorizontal: space[4], paddingVertical: space[1] },
  listDivider: { borderTopWidth: 1, borderTopColor: color.line },
  recent: { backgroundColor: color.hero, borderRadius: radius.cardLarge, paddingTop: 14, paddingHorizontal: space[4], paddingBottom: space[1] },
  recentTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space[1] },
  recentTitle: { fontFamily: font.bodySemi, fontSize: 16, color: color.onHero },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: space[1], minHeight: touch, paddingLeft: space[2] },
  seeAllText: { fontFamily: font.body, fontSize: 13, color: color.onInk },
  divider: { borderTopWidth: 1, borderTopColor: color.heroRaised },
  recentEmpty: { ...type.body, fontSize: 14, color: color.onInk, textAlign: 'center', paddingVertical: space[4] },
}));
