import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { budgetKeys, useBudgets, useSetBudget } from '@/api/budgets';
import { coupleKey, expenseKeys, useCouple, useExpenses } from '@/api/expenses';
import { BUDGET_STEP, budgetMood, budgetStatus, daysLeftInMonth, daysLeftLabel, monthBudget, monthBudgetLine, stepLimit, type BudgetTone } from '@/lib/budgets';
import { isoDate, monthOf } from '@/lib/dates';
import { formatMoney, type Currency } from '@/lib/money';
import { Icon, type IconName } from '@/ui/Icon';
import { Miti } from '@/ui/Miti';
import { Pending, Screen } from '@/ui/Screen';
import { font, radius, space, touch, type CategoryId, type Palette } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

const onInk = (c: Palette): Record<BudgetTone, string> => ({ ok: c.positiveOnInk, warning: c.warningOnInk, over: c.negativeOnInk, none: c.inkTrack });
const bar = (c: Palette): Record<BudgetTone, string> => ({ ok: c.positive, warning: c.warning, over: c.negative, none: c.line });
const text = (c: Palette): Record<BudgetTone, string> => ({ ok: c.textSecondary, warning: c.warningText, over: c.negative, none: c.textSecondary });

// 12 · Presupuestos (V3-Presupuestos): the month's gauge with Miti (happy, content, then watchful from 80 %), then a
// monthly limit per category against shared spending, moved with − / +.
export default function Budgets() {
  const { m, d } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const client = useQueryClient();
  const couple = useCouple();
  const expenses = useExpenses();
  const budgets = useBudgets();
  const save = useSetBudget();

  if (!couple.data || !expenses.data || !budgets.data) {
    return (
      <Screen title={m.budgetsScreen.title} back="back">
        <Pending
          failed={couple.isError || expenses.isError || budgets.isError}
          onRetry={() => [coupleKey, expenseKeys.all, budgetKeys.all].forEach((queryKey) => client.invalidateQueries({ queryKey }))}
        />
      </Screen>
    );
  }

  const today = new Date();
  const month = monthOf(isoDate(today));
  const { currency } = couple.data;
  const b = monthBudget(expenses.data, budgets.data, month, currency, m);
  const fmt = (n: number) => formatMoney(n, currency);
  const ratio = b.totalLimitMinor > 0 ? b.spentMinor / b.totalLimitMinor : 0;
  const hasLimits = b.totalLimitMinor > 0;
  const line = monthBudgetLine(b.spentMinor, b.totalLimitMinor, currency, m);

  return (
    <Screen title={m.budgetsScreen.title} back="back">
      <Text style={[type.label, { fontSize: 14, color: color.textSecondary, textAlign: 'center', marginTop: -space[2] }]}>
        {m.budgetsScreen.monthHeader(d.monthName(today), daysLeftLabel(daysLeftInMonth(today), m))}
      </Text>
      <View style={styles.month} accessible accessibilityLabel={hasLimits ? m.budgetsScreen.gaugeA11y(b.pct, `${m.ui.amountOf(fmt(b.spentMinor), fmt(b.totalLimitMinor))}. ${line}`) : m.budgetsScreen.noLimitsA11y}>
        <Gauge ratio={ratio} tone={hasLimits ? b.status.tone : 'none'} face={budgetMood(b.spentMinor, b.totalLimitMinor)} />
        <View style={{ flex: 1, minWidth: 0 }}>
          {hasLimits && (
            <>
              <Text style={[styles.pct, styles.tabular]}>{b.pct} %</Text>
              <Text style={[type.label, styles.tabular, { fontFamily: font.body, color: color.onInk }]}>{m.ui.amountOf(fmt(b.spentMinor), fmt(b.totalLimitMinor))}</Text>
            </>
          )}
          <Text style={[styles.monthLine, { color: hasLimits ? onInk(color)[b.status.tone] : color.onHero }]}>{line}</Text>
        </View>
      </View>

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {m.budgetsScreen.byCategory}
        </Text>
        <Text style={[type.meta, { color: color.textSecondary }]}>{m.budgetsScreen.stepHint(fmt(BUDGET_STEP[currency]))}</Text>
      </View>
      {b.categories.map((c) => (
        <CategoryBudget
          key={c.category}
          category={c.category}
          limitMinor={c.limitMinor}
          spentMinor={c.spentMinor}
          currency={currency}
          onSave={(limitMinor, done) => save.mutate({ category: c.category, month: `${month}-01`, limitMinor }, { onSettled: done })}
        />
      ))}
      {save.isError && (
        <Text style={[type.label, { color: color.negative, textAlign: 'center' }]} accessibilityLiveRegion="polite">
          {m.budgetsScreen.saveFailed}
        </Text>
      )}

      {/* v3: how − / + work sits under the list, as a footnote. */}
      <Text style={[type.body, styles.footnote, { color: color.textSecondary }]}>{m.budgetsScreen.help(fmt(BUDGET_STEP[currency]))}</Text>
    </Screen>
  );
}

/**
 * One category: − / + change a local draft at once (holding repeats), and the draft is saved 600 ms after the last
 * change, so holding + to $2.500.000 is one write, not fifty.
 */
function CategoryBudget({ category, limitMinor, spentMinor, currency, onSave }: { category: CategoryId; limitMinor: number; spentMinor: number; currency: Currency; onSave: (limitMinor: number, done: () => void) => void }) {
  const { m } = useI18n();
  const { color, type, categories } = useTheme();
  const styles = useStyles();
  const cat = categories[category];
  const [draft, setDraft] = useState<number | null>(null);
  const limit = draft ?? limitMinor;
  const status = budgetStatus(spentMinor, limit, currency, m);
  const fmt = (n: number) => formatMoney(n, currency);

  const saveRef = useRef(onSave);
  useEffect(() => {
    saveRef.current = onSave;
  });
  useEffect(() => {
    if (draft === null || draft === limitMinor) return;
    const t = setTimeout(() => saveRef.current(draft, () => setDraft(null)), 600);
    return () => clearTimeout(t);
  }, [draft, limitMinor]);

  const step = (direction: 1 | -1) => setDraft((d) => stepLimit(d ?? limitMinor, direction, currency));

  return (
    <View style={styles.card}>
      <View style={styles.cardRow}>
        <View style={[styles.dot, { backgroundColor: cat.color }]} />
        <View style={{ flex: 1, minWidth: 0 }} accessible accessibilityLabel={limit > 0 ? `${cat.name}: ${m.ui.amountOf(fmt(spentMinor), fmt(limit))}` : m.budgetsScreen.noLimitA11y(cat.name, fmt(spentMinor))}>
          <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 15 }]} numberOfLines={1}>
            {cat.name}
          </Text>
          <Text style={[type.meta, styles.tabular, { color: color.textSecondary }]}>{m.budgetsScreen.spentThisMonth(fmt(spentMinor))}</Text>
        </View>
        <StepButton icon="minus" label={m.budgetsScreen.lower(cat.name)} disabled={limit === 0} onStep={() => step(-1)} />
        <Text style={[styles.limit, styles.tabular]} aria-hidden>
          {limit > 0 ? fmt(limit) : '—'}
        </Text>
        <StepButton icon="plus" label={m.budgetsScreen.raise(cat.name)} onStep={() => step(1)} />
      </View>
      <View style={[styles.track, { backgroundColor: color.surface2 }]} aria-hidden>
        {limit > 0 && <View style={[styles.fill, { width: `${Math.min(status.ratio, 1) * 100}%`, backgroundColor: bar(color)[status.tone] }]} />}
      </View>
      <Text style={[type.label, { color: text(color)[status.tone], fontSize: 13 }]}>{status.text}</Text>
    </View>
  );
}

/** The month's ring: how much of all the limits is spent, in the status colour, with Miti in the middle. */
function Gauge({ ratio, tone, face }: { ratio: number; tone: BudgetTone; face: 'feliz' | 'contento' | 'atento' }) {
  const { color } = useTheme();
  const r = 40;
  const circ = 2 * Math.PI * r;
  return (
    <View style={{ width: 96, height: 96, alignItems: 'center', justifyContent: 'center' }} aria-hidden>
      <Svg width={96} height={96} viewBox="0 0 96 96" style={StyleSheet.absoluteFill}>
        <Circle cx={48} cy={48} r={r} stroke={color.inkTrack} strokeWidth={8} fill="none" />
        {ratio > 0 && (
          <Circle
            cx={48}
            cy={48}
            r={r}
            stroke={onInk(color)[tone === 'none' ? 'ok' : tone]}
            strokeWidth={8}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${Math.min(ratio, 1) * circ} ${circ}`}
            transform="rotate(-90 48 48)"
          />
        )}
      </Svg>
      <Miti size={52} face={face} animated />
    </View>
  );
}

/** Round − / + : one step on tap; holding repeats after 400 ms, every 90 ms. */
function StepButton({ icon, label, onStep, disabled }: { icon: IconName; label: string; onStep: () => void; disabled?: boolean }) {
  const { color } = useTheme();
  const styles = useStyles();
  const delay = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeat = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => {
    if (delay.current) clearTimeout(delay.current);
    if (repeat.current) clearInterval(repeat.current);
    delay.current = repeat.current = null;
  };
  useEffect(() => stop, []);
  useEffect(() => {
    if (disabled) stop();
  }, [disabled]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPressIn={() => {
        onStep();
        delay.current = setTimeout(() => {
          repeat.current = setInterval(onStep, 90);
        }, 400);
      }}
      onPressOut={stop}
      style={[styles.step, disabled && { opacity: 0.4 }]}
    >
      <Icon name={icon} size={20} color={color.ink} />
    </Pressable>
  );
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  month: { backgroundColor: color.hero, borderRadius: radius.sheet, padding: space[4], flexDirection: 'row', alignItems: 'center', gap: 14 },
  pct: { fontFamily: font.display, fontSize: 26, letterSpacing: -0.5, color: color.onHero },
  monthLine: { fontFamily: font.bodyBold, fontSize: 15, marginTop: 6 },
  tabular: { fontVariant: ['tabular-nums'] },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: space[1], marginBottom: -space[1] },
  sectionTitle: { fontFamily: font.bodyBold, fontSize: 15, color: color.ink },
  card: { backgroundColor: color.surface, borderRadius: 20, paddingVertical: space[3], paddingLeft: 14, paddingRight: space[3], gap: 10 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  limit: { minWidth: 58, textAlign: 'center', fontFamily: font.bodyBold, fontSize: 15, color: color.ink },
  step: { width: touch, height: touch, borderRadius: touch / 2, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center' },
  footnote: { fontSize: 12, lineHeight: 18, marginHorizontal: space[1] },
}));
