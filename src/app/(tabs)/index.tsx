import { useQueryClient } from '@tanstack/react-query';
import { Link, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { balanceKeys, useMyBalance, useSettlements } from '@/api/balance';
import { useBudgets } from '@/api/budgets';
import { useHousehold, useRegenerateJoinCode } from '@/api/household';
import { coupleKey, expenseKeys, useCouple, useExpenses, type Expense } from '@/api/expenses';
import { balanceBasis, balanceHeadline, monthSpend, sharedCount } from '@/lib/balance';
import { isoDate, monthOf } from '@/lib/dates';
import { inviteCodeExpired } from '@/lib/joinCode';
import { budgetStatus, daysLeftInMonth, daysLeftLabel, monthBudget, type BudgetTone } from '@/lib/budgets';
import { formatMoney, type Currency } from '@/lib/money';
import { CaptureCards } from '@/ui/CaptureCards';
import { ExpenseRow } from '@/ui/ExpenseRow';
import { NavButton, Pending, Screen } from '@/ui/Screen';
import { Icon } from '@/ui/Icon';
import { Miti } from '@/ui/Miti';
import { PressScale } from '@/ui/Press';
import { ProfileButton } from '@/ui/ProfileButton';
import { ProgressBar } from '@/ui/ProgressBar';
import { Shortcuts } from '@/ui/Shortcuts';
import { font, radius, space, touch, type Palette } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

const RECENT = 4;

// 05 · Inicio (v3: V3-Inicio, V3-AMano, V3-Gratis): while the partner hasn't joined, the invite card first; then the
// stack of the live balance and this month's shared spending by who paid, Agregar un gasto (Escanear · Dictar), the
// shortcut row, the month's budget, and the latest expenses on the hero card.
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
      {!couple.data.partnerJoined && <InviteCard partnerName={partner.name} />}

      {/* Inicio's stack (DESIGN_V3.md §4): the balance on top, this month's shared spending tucked under it. */}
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
          // Settled is said in words, with Miti happy, on a neutral card (D3).
          <View style={styles.even} accessible accessibilityLabel={`${headline}. ${basis}`}>
            <Miti size={56} face="feliz" animated />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.evenTitle}>{headline}</Text>
              <Text style={styles.evenBasis}>{basis}</Text>
            </View>
          </View>
        )}

        <View style={styles.spent}>
          <View style={{ gap: 2 }}>
            <Text style={styles.spentLabel}>{m.home.spentTogether(d.monthName(today))}</Text>
            <Text style={styles.spentFigure}>{fmt(month.totalMinor)}</Text>
          </View>
          {month.totalMinor > 0 && paidSum > 0 ? (
            <>
              <ProgressBar
                segments={[
                  { value: month.byMeMinor / paidSum, color: color.me },
                  { value: month.byPartnerMinor / paidSum, color: color.partner },
                ]}
              />
              <View style={styles.legend}>
                <Paid name={me.name} amount={fmt(month.byMeMinor)} dot={color.me} />
                <Paid name={partner.name} amount={fmt(month.byPartnerMinor)} dot={color.partner} />
              </View>
            </>
          ) : (
            <Text style={styles.muted}>{m.home.noSharedThisMonth}</Text>
          )}
        </View>
      </View>

      <CaptureCards />

      <Shortcuts />

      <BudgetCard expenses={expenses.data} month={monthOf(isoDate(today))} today={today} currency={currency} />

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
    <View style={styles.card}>
      <View style={styles.cardTitle}>
        <View style={[styles.inviteTile, { backgroundColor: color.partnerTint }]} aria-hidden>
          <Icon name="share" size={18} color={color.partnerText} />
        </View>
        <Text style={[styles.cardHeading, { alignSelf: 'center' }]} accessibilityRole="header">
          {m.home.invite.title(partnerName)}
        </Text>
      </View>
      <Text style={styles.muted}>
        {expired ? m.home.invite.expired(partnerName) : m.home.invite.active(partnerName, joinCode ?? '', until)}
      </Text>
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

/** "Presupuesto del mes 72 % ›": the month against the limits; opens Presupuestos. Hidden while budgets load. */
function BudgetCard({ expenses, month, today, currency }: { expenses: Expense[]; month: string; today: Date; currency: Currency }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const budgets = useBudgets();
  if (!budgets.data) return null;
  const b = monthBudget(expenses, budgets.data, month, currency, m);
  const fmt = (n: number) => formatMoney(n, currency);
  const status = budgetStatus(b.spentMinor, b.totalLimitMinor, currency, m);

  return (
    <Link href="/budgets" asChild>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={b.totalLimitMinor > 0 ? m.home.budgetA11y(b.pct, m.ui.amountOf(fmt(b.spentMinor), fmt(b.totalLimitMinor)), status.text) : m.home.budgetSetUpA11y}
        scaleTo={0.98}
        style={styles.card}
      >
        <View style={styles.cardTitle}>
          <Text style={styles.cardHeading}>{m.home.budgetTitle}</Text>
          {b.totalLimitMinor > 0 && <Text style={[type.row, styles.tabular, { color: color.textSecondary, fontSize: 15 }]}>{b.pct}%</Text>}
          <Icon name="forward" size={16} color={color.iconOff} />
        </View>
        {b.totalLimitMinor > 0 ? (
          <>
            <ProgressBar segments={[{ value: Math.min(b.spentMinor / b.totalLimitMinor, 1), color: budgetBar(color)[status.tone] }]} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[3] }}>
              <Text style={[styles.muted, styles.tabular]}>{m.ui.amountOf(fmt(b.spentMinor), fmt(b.totalLimitMinor))}</Text>
              <Text style={[styles.muted, { color: status.tone === 'ok' ? color.textSecondary : status.tone === 'over' ? color.negative : color.warningText }]}>
                {status.tone === 'ok' ? daysLeftLabel(daysLeftInMonth(today), m) : status.text}
              </Text>
            </View>
          </>
        ) : (
          <Text style={styles.muted}>{m.home.budgetSetUp}</Text>
        )}
      </PressScale>
    </Link>
  );
}

function Paid({ name, amount, dot }: { name: string; amount: string; dot: string }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <View style={[styles.dot, { backgroundColor: dot }]} />
        <Text style={[type.label, { color: color.textSecondary, fontFamily: font.body }]} numberOfLines={1}>
          {m.chart.paidBy(name)}
        </Text>
      </View>
      <Text style={[type.row, styles.tabular, { fontFamily: font.bodyBold, fontSize: 15 }]}>{amount}</Text>
    </View>
  );
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { fontFamily: font.brand, fontSize: 15, lineHeight: 18 },
  names: { fontFamily: font.bodySemi, fontSize: 20, lineHeight: 24, letterSpacing: -0.5, color: color.ink },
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
    padding: space[5],
    borderRadius: radius.cardLarge,
    borderWidth: 1.5,
    borderColor: color.ink,
    backgroundColor: color.surface,
  },
  evenTitle: { fontFamily: font.display, fontSize: 28, lineHeight: 31, letterSpacing: -0.8, color: color.ink },
  evenBasis: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: color.textSecondary },
  // Tucked 26 px under the balance card; the extra top padding clears the part that hides behind it.
  spent: {
    zIndex: 2,
    marginTop: -26,
    paddingTop: 26 + 14,
    paddingBottom: space[4],
    paddingHorizontal: space[5],
    gap: space[3],
    backgroundColor: color.surface,
    borderBottomLeftRadius: radius.cardLarge,
    borderBottomRightRadius: radius.cardLarge,
  },
  spentLabel: { fontFamily: font.body, fontSize: 13, color: color.textTertiary },
  spentFigure: { ...type.figureMedium, fontFamily: font.bodySemi, fontSize: 26, lineHeight: 30 },
  card: { backgroundColor: color.surface, borderRadius: radius.card, padding: space[4], gap: space[3] },
  cardTitle: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  cardHeading: { ...type.row, fontSize: 15, fontFamily: font.bodyBold, flex: 1 },
  legend: { flexDirection: 'row', gap: space[4] },
  dot: { width: 10, height: 10, borderRadius: 5 },
  inviteTile: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  recent: { backgroundColor: color.hero, borderRadius: radius.cardLarge, paddingTop: 14, paddingHorizontal: space[4], paddingBottom: space[1] },
  recentTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space[1] },
  recentTitle: { fontFamily: font.bodySemi, fontSize: 16, color: color.onHero },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: space[1], minHeight: touch, paddingLeft: space[2] },
  seeAllText: { fontFamily: font.body, fontSize: 13, color: color.onInk },
  divider: { borderTopWidth: 1, borderTopColor: color.heroRaised },
  recentEmpty: { ...type.body, fontSize: 14, color: color.onInk, textAlign: 'center', paddingVertical: space[4] },
}));
