import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { balanceKeys, useSettlements } from '@/api/balance';
import { coupleKey, expenseKeys, useCouple, useExpenses } from '@/api/expenses';
import { activityView, countLabel, dailySpend, isCurrentOrLater, lastDays, periodLabel, periodRange, shiftPeriod, shiftRange, topCategories, type ActivityFilter, type DateRange, type Period } from '@/lib/activity';
import { isoDate, monthOf } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { ExpenseRow, PaymentRow } from '@/ui/ExpenseRow';
import { DatePickerSheet } from '@/ui/DatePickerSheet';
import { Chip, SearchField, Segmented } from '@/ui/Form';
import { Icon } from '@/ui/Icon';
import { Miti } from '@/ui/Miti';
import { PeriodNav } from '@/ui/PeriodNav';
import { PressScale } from '@/ui/Press';
import { NavButton, Pending, Screen } from '@/ui/Screen';
import { ProfileButton } from '@/ui/ProfileButton';
import { SpendStrip } from '@/ui/SpendChart';
import { font, radius, space, touch } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

// 08 · Movimientos (V3-Movimientos): a day, week, month or picked range (Rango) of expenses and payments, a strip of
// shared spending per day (tap a bar for that day), search behind the header's magnifier, and filters.
export default function Activity() {
  const { m, d } = useI18n();
  const { color, categories } = useTheme();
  const styles = useStyles();
  const client = useQueryClient();
  const couple = useCouple();
  const expenses = useExpenses();
  const settlements = useSettlements();

  const today = new Date();
  const [period, setPeriod] = useState<Period | 'range'>('month');
  // Any date inside the period shown; the arrows move it one day, week or month.
  const [anchor, setAnchor] = useState(isoDate(today));
  // Rango: the picked from–to range; it starts on the last 7 days and the arrows move it by its own length.
  const [custom, setCustom] = useState<DateRange>(() => lastDays(7, today));
  const range = useMemo(() => (period === 'range' ? custom : periodRange(period, anchor)), [period, anchor, custom]);
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [picking, setPicking] = useState(false);
  // Bumped on every open so the calendar starts on the period shown, not where it was last browsed.
  const [opens, setOpens] = useState(0);
  // Resumen's day line opens Movimientos on that day (?day=YYYY-MM-DD).
  const { day } = useLocalSearchParams<{ day?: string }>();
  const [openedDay, setOpenedDay] = useState<string | undefined>(undefined);
  if (day !== openedDay) {
    setOpenedDay(day);
    if (day && /^\d{4}-\d{2}-\d{2}$/.test(day)) {
      setAnchor(day);
      setPeriod('day');
    }
  }

  const ready = couple.data && expenses.data && settlements.data;
  const me = couple.data?.me;
  const partner = couple.data?.partner;
  const view = useMemo(
    () =>
      ready && me && partner
        ? activityView(expenses.data!, settlements.data!, { ...range, me: me.id, filter, query, names: { [me.id]: me.name, [partner.id]: partner.name }, m })
        : null,
    [ready, expenses.data, settlements.data, range, me, partner, filter, query, m],
  );
  // Days with an expense or a payment get a dot in the calendar.
  const marked = useMemo(
    () => new Set([...(expenses.data ?? []).map((e) => e.spentOn), ...(settlements.data ?? []).map((p) => p.paidOn)]),
    [expenses.data, settlements.data],
  );
  const chart = useMemo(
    () => (expenses.data && me ? dailySpend(expenses.data, range.start, range.end, me.id) : []),
    [expenses.data, me, range],
  );

  // "Prueba:" under the search field: the categories used most in the period shown.
  const suggestions = useMemo(
    () => topCategories((expenses.data ?? []).filter((e) => e.spentOn >= range.start && e.spentOn <= range.end)),
    [expenses.data, range],
  );

  if (!view || !couple.data) {
    return (
      <Screen title={m.activityScreen.title} action={<ProfileButton />}>
        <Pending
          failed={couple.isError || expenses.isError || settlements.isError}
          onRetry={() => [coupleKey, expenseKeys.all, balanceKeys.settlements].forEach((queryKey) => client.invalidateQueries({ queryKey }))}
        />
      </Screen>
    );
  }

  const filters: { id: ActivityFilter; label: string }[] = [
    { id: 'all', label: m.activityScreen.all },
    { id: 'mine', label: m.activityScreen.paidBy(couple.data.me.name) },
    { id: 'theirs', label: m.activityScreen.paidBy(couple.data.partner.name) },
    { id: 'payments', label: m.activityScreen.payments },
  ];
  // "Nada coincide" and "Ver todo" only when the period has movements that the filter or the search hid.
  const narrowed = (filter !== 'all' || query.trim() !== '') && view.count > 0;
  const todayIso = isoDate(today);
  const atLatest = period === 'range' ? custom.end >= todayIso : isCurrentOrLater(period, anchor, today);
  const periods: { id: Period | 'range'; label: string }[] = [
    { id: 'day', label: m.activityScreen.day },
    { id: 'week', label: m.activityScreen.week },
    { id: 'month', label: m.activityScreen.month },
    { id: 'range', label: m.activityScreen.range },
  ];
  const emptyTitle =
    period === 'day' ? m.activityScreen.emptyDay
      : period === 'week' ? m.activityScreen.emptyWeek
        : period === 'range' ? m.activityScreen.emptyRange
          : m.activityScreen.emptyMonth(d.monthNameOf(monthOf(anchor)));
  const toggleSearch = () => {
    // Closing the search clears it, so nothing stays filtered out of sight.
    if (searching) setQuery('');
    setSearching(!searching);
  };
  const seeAll = () => {
    setFilter('all');
    setQuery('');
  };
  const header = (
    <View style={styles.headerActions}>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={searching ? m.activityScreen.closeSearch : m.activityScreen.searchLabel}
        accessibilityState={{ expanded: searching }}
        onPress={toggleSearch}
        style={StyleSheet.flatten([styles.searchButton, searching && styles.searchButtonOn])}
      >
        <Icon name={searching ? 'close' : 'search'} size={18} color={searching ? color.onPrimary : color.ink} />
      </PressScale>
      <ProfileButton />
    </View>
  );
  const move = (delta: number) => (period === 'range' ? setCustom(shiftRange(custom, delta, todayIso)) : setAnchor(shiftPeriod(period, anchor, delta)));

  return (
    <Screen title={m.activityScreen.title} action={header}>
      {searching && (
        <View style={styles.searchBox}>
          <SearchField label={m.activityScreen.searchLabel} placeholder={m.activityScreen.searchPlaceholder} value={query} onChangeText={setQuery} autoFocus ring />
          {suggestions.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.suggestions} style={styles.chipsBleed}>
              <Text style={styles.tryLabel}>{m.activityScreen.tryLabel}</Text>
              {suggestions.map((id) => (
                <PressScale key={id} accessibilityRole="button" onPress={() => setQuery(categories[id].name)} style={styles.suggestion}>
                  <Text style={styles.suggestionText}>{categories[id].name}</Text>
                </PressScale>
              ))}
            </ScrollView>
          )}
        </View>
      )}

      <Segmented label={m.activityScreen.periodLabel} options={periods} value={period} onChange={setPeriod} />

      <PeriodNav
        title={period === 'range' ? d.rangeLabel(custom.start, custom.end, today) : periodLabel(period, anchor, today, d)}
        subtitle={m.activityScreen.subtitle(countLabel(view.count, m), formatMoney(view.expensesTotalMinor, couple.data.currency))}
        onPrevious={() => move(-1)}
        onNext={() => move(1)}
        nextDisabled={atLatest}
        onTitlePress={() => {
          setOpens((n) => n + 1);
          setPicking(true);
        }}
        titleHint={m.activityScreen.changeDate}
      />

      <DatePickerSheet
        key={opens}
        visible={picking}
        period={period}
        value={period === 'range' ? custom.end : anchor}
        today={todayIso}
        marked={marked}
        onSelect={setAnchor}
        range={custom}
        onSelectRange={setCustom}
        onClose={() => setPicking(false)}
      />

      {/* In the Día view the strip would be one bar: the list says it. */}
      {period !== 'day' && (
        <SpendStrip
          days={chart}
          currency={couple.data.currency}
          meName={couple.data.me.name}
          partnerName={couple.data.partner.name}
          onPickDay={(date) => {
            setAnchor(date);
            setPeriod('day');
          }}
        />
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} accessibilityRole="radiogroup" style={styles.chipsBleed}>
        {filters.map((f) => (
          <Chip key={f.id} label={f.label} selected={filter === f.id} onPress={() => setFilter(f.id)} />
        ))}
      </ScrollView>

      {view.days.length === 0 ? (
        <Empty
          title={narrowed ? m.activityScreen.noMatch : filter === 'payments' && !query.trim() ? m.activityScreen.noPayments : emptyTitle}
          hint={narrowed ? m.activityScreen.noMatchHint : atLatest ? m.activityScreen.emptyNowHint : m.activityScreen.emptyPastHint}
          onSeeAll={narrowed ? seeAll : undefined}
        />
      ) : (
        view.days.map((day) => (
          <View key={day.date} style={{ gap: 6 }}>
            {/* In the Día view the switcher already names the day. */}
            {period !== 'day' && (
              <View
                style={styles.dayHeader}
                accessible
                accessibilityRole="header"
                accessibilityLabel={day.expensesMinor > 0 ? m.activityScreen.dayA11y(d.dayHeading(day.date, today), formatMoney(day.expensesMinor, couple.data.currency)) : d.dayHeading(day.date, today)}
              >
                <Text style={styles.dayTitle}>{d.dayHeading(day.date, today)}</Text>
                {day.expensesMinor > 0 && <Text style={[styles.dayTitle, styles.dayTotal]}>{formatMoney(day.expensesMinor, couple.data.currency)}</Text>}
              </View>
            )}
            <View style={styles.card}>
              {day.items.map((item, i) => (
                <View key={item.kind === 'expense' ? item.expense.id : item.payment.id} style={i > 0 ? styles.divider : undefined}>
                  {item.kind === 'expense' ? (
                    <ExpenseRow expense={item.expense} couple={couple.data} lead="person" />
                  ) : (
                    <PaymentRow payment={item.payment} couple={couple.data} lead="person" />
                  )}
                </View>
              ))}
            </View>
          </View>
        ))
      )}
    </Screen>
  );
}

/** "Estado vacío: qué pasó y qué hacer." Miti dormido: nothing happened here. "Ver todo" when filters hid it. */
function Empty({ title, hint, onSeeAll }: { title: string; hint: string; onSeeAll?: () => void }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.empty}>
      <Miti size={64} face="dormido" animated />
      <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 18, marginTop: space[1] }]}>{title}</Text>
      <Text style={[type.body, { color: color.textSecondary, textAlign: 'center', fontSize: 14, lineHeight: 20 }]}>{hint}</Text>
      {onSeeAll && (
        <View style={{ marginTop: space[3] }}>
          <NavButton label={m.activityScreen.seeAll} onPress={onSeeAll} />
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  // Chips scroll edge to edge, past the screen's 20 px margin.
  chipsBleed: { marginHorizontal: -space[5], flexGrow: 0 },
  chips: { gap: space[2], paddingHorizontal: space[5] },
  headerActions: { flexDirection: 'row', gap: space[2] },
  searchButton: { width: touch, height: touch, borderRadius: touch / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  searchButtonOn: { backgroundColor: color.ink },
  searchBox: { gap: space[2], marginTop: -space[2] },
  suggestions: { gap: 6, paddingHorizontal: space[5], alignItems: 'center' },
  tryLabel: { fontFamily: font.body, fontSize: 12, color: color.textSecondary },
  suggestion: { minHeight: touch, justifyContent: 'center', paddingHorizontal: space[3], borderRadius: touch / 2, backgroundColor: color.surface },
  suggestionText: { fontFamily: font.bodySemi, fontSize: 13, color: color.ink },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: space[2], marginTop: space[1] },
  dayTitle: { fontFamily: font.bodySemi, fontSize: 13, color: color.textSecondary },
  dayTotal: { fontVariant: ['tabular-nums'] },
  card: { backgroundColor: color.surface, borderRadius: radius.card, paddingHorizontal: 14, paddingVertical: space[1] },
  divider: { borderTopWidth: 1, borderTopColor: color.line },
  empty: { alignItems: 'center', gap: space[1], paddingVertical: space[6], paddingHorizontal: space[5] },
}));
