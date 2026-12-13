import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type Couple, type Expense, type ExpenseInput } from '@/api/expenses';
import { daysAgo } from '@/lib/dates';
import { CURRENCY_SYMBOL, formatAmountInput, formatMoney, parseMoneyInput, toInputText } from '@/lib/money';
import { expenseEffect, splitShares, type SplitMode } from '@/lib/splits';
import { Avatar } from './Avatar';
import { Chip } from './Form';
import { Icon, type IconName } from './Icon';
import { PressScale } from './Press';
import { NavButton } from './Screen';
import { font, radius, space, touch, type CategoryId, noFocusRing } from './tokens';
import { makeStyles, useTheme } from './theme';
import { useI18n } from '@/i18n';

const PCT_CHIPS = [30, 40, 50, 60, 70];

interface ExpenseFormProps {
  title: string;
  saveLabel: string;
  couple: Couple;
  /** Pre-fills the form when editing. */
  initial?: Expense;
  /** Pre-fills a new expense (from Dictar, or Escanear's "Editar"). */
  draft?: Partial<ExpenseInput>;
  saving: boolean;
  error?: string | null;
  onSave: (input: ExpenseInput) => void;
}

export function ExpenseForm({ title, saveLabel, couple, initial, draft: prefill, saving, error, onSave }: ExpenseFormProps) {
  const { m, d: dl } = useI18n();
  const { color, type, categories } = useTheme();
  const styles = useStyles();
  const { me, partner, currency } = couple;
  const start = initial ?? prefill;
  const [amountText, setAmountText] = useState(start?.amountMinor ? toInputText(start.amountMinor, currency) : '');
  const [description, setDescription] = useState(start?.description ?? '');
  const [paidBy, setPaidBy] = useState(start?.paidBy || me.id);
  const [category, setCategory] = useState<CategoryId>(start?.category ?? 'super');
  // New expenses start from the couple's default (Ajustes › División predeterminada).
  const [splitMode, setSplitMode] = useState<SplitMode>(start?.splitMode ?? couple.defaultSplit);
  // The chips read "me / partner"; the database stores the payer's percentage.
  const [myPct, setMyPct] = useState(() => {
    if (start?.splitMode !== 'pct' || start.splitPct == null) return couple.myDefaultPct;
    return (start.paidBy || me.id) === me.id ? start.splitPct : 100 - start.splitPct;
  });
  const [spentOn, setSpentOn] = useState(start?.spentOn ?? daysAgo(0));

  const amountMinor = parseMoneyInput(amountText, currency);
  const payerPct = paidBy === me.id ? myPct : 100 - myPct;
  const draft = { paidBy, amountMinor, splitMode, splitPct: splitMode === 'pct' ? payerPct : null };
  const effect = amountMinor > 0 ? expenseEffect(draft, me.id) : 0;
  const payerName = paidBy === me.id ? me.name : partner.name;
  const otherName = paidBy === me.id ? partner.name : me.name;
  const canSave = amountMinor > 0 && !saving;

  const fmt = (n: number) => formatMoney(n, currency);
  const preview =
    amountMinor <= 0
      ? m.expenseForm.previewEmpty
      : effect > 0
        ? m.expenseForm.previewOwedToYou(partner.name, fmt(effect))
        : effect < 0
          ? m.expenseForm.previewYouOwe(fmt(effect), partner.name)
          : m.expenseForm.previewNone;
  const previewColor = effect > 0 ? color.positiveText : effect < 0 ? color.negative : color.textSecondary;

  const splitOptions: { id: SplitMode; title: string; sub: string }[] = [
    {
      id: 'half',
      title: m.expenseForm.half,
      sub: amountMinor > 0 ? m.expenseForm.halfEach(fmt(splitShares({ ...draft, splitMode: 'half' }).partner)) : m.expenseForm.halfEachEmpty,
    },
    { id: 'pct', title: m.expenseForm.pct, sub: `${me.name} ${myPct}% · ${partner.name} ${100 - myPct}%` },
    { id: 'other', title: m.expenseForm.other(otherName), sub: m.expenseForm.otherDetail(otherName, payerName) },
    { id: 'personal', title: m.expenseForm.personal(payerName), sub: m.expenseForm.personalDetail },
  ];

  const pctChips = PCT_CHIPS.includes(myPct) ? PCT_CHIPS : [...PCT_CHIPS, myPct].sort((a, b) => a - b);
  const dateChips = [daysAgo(0), daysAgo(1), daysAgo(2)];
  if (!dateChips.includes(spentOn)) dateChips.push(spentOn);

  const save = () => {
    if (!canSave) return;
    onSave({
      id: initial?.id,
      paidBy,
      amountMinor,
      category,
      description: description.trim() || categories[category].name,
      spentOn,
      splitMode,
      splitPct: splitMode === 'pct' ? payerPct : null,
    });
  };

  const categoryIds = Object.keys(categories) as CategoryId[];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <PressScale accessibilityRole="button" accessibilityLabel={m.ui.close} onPress={() => router.back()} style={styles.roundButton}>
            <Icon name="close" size={18} color={color.ink} />
          </PressScale>
          <Text style={[type.bar, styles.title]} accessibilityRole="header" numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.roundSpacer} />
        </View>

        <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* The amount first and large (DESIGN_V3.md §3, hero figure), the description under it. */}
          <View style={styles.amountBlock}>
            <Text nativeID="amount-label" style={styles.label}>
              {m.expenseForm.amount}
            </Text>
            <View style={styles.amountRow}>
              <Text style={styles.symbol}>{CURRENCY_SYMBOL[currency]}</Text>
              <TextInput
                accessibilityLabel={m.expenseForm.amountA11y(currency)}
                aria-labelledby="amount-label"
                value={amountText}
                onChangeText={(text) => setAmountText(formatAmountInput(text, currency))}
                placeholder="0"
                placeholderTextColor={color.textTertiary}
                keyboardType={currency === 'COP' ? 'number-pad' : 'decimal-pad'}
                inputMode={currency === 'COP' ? 'numeric' : 'decimal'}
                autoFocus={!initial}
                // Sized to its digits so the symbol and the code stay next to the number, centred together.
                style={[styles.amountInput, { width: amountWidth(amountText) }]}
              />
              <Text style={styles.code}>{currency}</Text>
            </View>
            <TextInput
              accessibilityLabel={m.expenseForm.description}
              value={description}
              onChangeText={setDescription}
              placeholder={m.expenseForm.descriptionPlaceholder}
              placeholderTextColor={color.textTertiary}
              maxLength={80}
              style={styles.textInput}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{m.expenseForm.category}</Text>
            <View style={styles.chips} accessibilityRole="radiogroup">
              {categoryIds.map((id) => {
                const cat = categories[id];
                const on = category === id;
                return (
                  <PressScale
                    key={id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={cat.name}
                    onPress={() => setCategory(id)}
                    style={[styles.catChip, on && styles.chipOn]}
                  >
                    <Icon name={cat.icon as IconName} size={16} color={on ? color.onPrimary : color.ink} />
                    <Text style={[styles.chipText, { color: on ? color.onPrimary : color.ink }]} numberOfLines={1}>
                      {cat.name}
                    </Text>
                  </PressScale>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{m.expenseForm.whoPaid}</Text>
            <View style={styles.row} accessibilityRole="radiogroup">
              {[me, partner].map((p) => {
                const on = paidBy === p.id;
                return (
                  <PressScale
                    key={p.id || 'partner'}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on, disabled: !p.id }}
                    accessibilityLabel={m.expenseForm.paidBy(p.name)}
                    accessibilityHint={p.id ? undefined : m.expenseForm.partnerNotYet}
                    // Until the partner joins they have no account, so only you can be the payer.
                    disabled={!p.id}
                    onPress={() => setPaidBy(p.id)}
                    style={[styles.payer, on && styles.chipOn, !p.id && { opacity: 0.5 }]}
                  >
                    <Avatar name={p.name} isMe={p.id === me.id} avatar={p.avatar} size={30} />
                    <Text style={[styles.chipText, { fontSize: 15, flexShrink: 1, color: on ? color.onPrimary : color.ink }]} numberOfLines={1}>
                      {p.name}
                    </Text>
                  </PressScale>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{m.expenseForm.howSplit}</Text>
            <View style={{ gap: space[2] }} accessibilityRole="radiogroup">
              {splitOptions.map((o) => {
                const on = splitMode === o.id;
                return (
                  <PressScale
                    key={o.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${o.title}. ${o.sub}`}
                    onPress={() => setSplitMode(o.id)}
                    scaleTo={0.98}
                    style={[styles.split, on && styles.splitOn]}
                  >
                    <View style={[styles.ring, { borderColor: on ? color.ink : color.iconOff }]}>{on && <View style={styles.dot} />}</View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 15 }]}>{o.title}</Text>
                      <Text style={[type.label, { color: color.textSecondary, fontFamily: font.body }]}>{o.sub}</Text>
                    </View>
                  </PressScale>
                );
              })}
            </View>
            {splitMode === 'pct' && (
              <View style={{ gap: space[2], marginTop: space[1] }}>
                <Text style={styles.label}>
                  {me.name} / {partner.name}
                </Text>
                <View style={styles.chips} accessibilityRole="radiogroup">
                  {pctChips.map((p) => (
                    <Chip key={p} label={`${p} / ${100 - p}`} selected={myPct === p} onPress={() => setMyPct(p)} />
                  ))}
                </View>
              </View>
            )}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{m.expenseForm.date}</Text>
            <View style={styles.chips} accessibilityRole="radiogroup">
              {dateChips.map((d) => (
                <Chip key={d} label={dl.chipDate(d)} selected={spentOn === d} onPress={() => setSpentOn(d)} />
              ))}
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          {error ? (
            <Text style={[styles.preview, { color: color.negative }]} accessibilityRole="alert">
              {error}
            </Text>
          ) : (
            <Text style={[styles.preview, { color: previewColor }]} accessibilityLiveRegion="polite">
              {preview}
            </Text>
          )}
          <NavButton label={saving ? m.expenseForm.saving : saveLabel} onPress={save} disabled={!canSave} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/**
 * Roughly the width of the typed amount at the hero figure size (60 px): tabular digits ≈ 0.6 em, the grouping and
 * decimal marks ≈ 0.3 em; never under one digit.
 */
export function amountWidth(text: string) {
  const marks = (text.match(/[.,]/g) ?? []).length;
  return Math.max(text.length - marks, 1) * 36 + marks * 18 + 8;
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.background },
  flex: { flex: 1 },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[5] },
  roundButton: { width: touch, height: touch, borderRadius: touch / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  roundSpacer: { width: touch, height: touch },
  title: { flex: 1, textAlign: 'center' },
  content: { paddingHorizontal: space[5], paddingTop: space[2], paddingBottom: 28, gap: space[5] },
  amountBlock: { alignItems: 'center', gap: space[2] },
  field: { gap: space[2] },
  label: { ...type.label, color: color.textSecondary },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch', gap: 6 },
  symbol: { fontFamily: font.bodyMedium, fontSize: 28, color: color.textTertiary },
  // A large figure with no box around it; no focus ring on web (the caret shows focus).
  amountInput: { ...type.figureHero, flexShrink: 1, maxWidth: '78%', textAlign: 'center', padding: 0, minHeight: 64, ...noFocusRing },
  code: { ...type.label, fontFamily: font.bodyBold, color: color.textTertiary },
  textInput: {
    ...type.body,
    alignSelf: 'stretch',
    height: 52,
    borderRadius: 26,
    paddingHorizontal: space[5],
    backgroundColor: color.surface,
    textAlign: 'center',
    color: color.ink,
  },
  row: { flexDirection: 'row', gap: space[2] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  catChip: {
    height: touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: touch / 2,
    backgroundColor: color.surface,
  },
  chipOn: { backgroundColor: color.ink },
  chipText: { fontFamily: font.bodySemi, fontSize: 14 },
  payer: { flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 11, paddingRight: space[4], borderRadius: 26, backgroundColor: color.surface },
  split: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: space[4], minHeight: touch, borderRadius: radius.option, borderWidth: 2, borderColor: color.surface, backgroundColor: color.surface },
  // Picked option: a 2 px ink ring (DESIGN_V3.md §4, "Selected").
  splitOn: { borderColor: color.ink },
  ring: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.ink },
  // v3: the pinned button floats on the background, no rule above it.
  footer: { paddingHorizontal: space[5], paddingTop: space[3], paddingBottom: space[3], gap: 10, backgroundColor: color.background },
  preview: { ...type.label, fontFamily: font.bodyBold, fontSize: 14, textAlign: 'center' },
}));
