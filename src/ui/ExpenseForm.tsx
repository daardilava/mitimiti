import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMyBalance } from '@/api/balance';
import { type Couple, type Expense, type ExpenseInput } from '@/api/expenses';
import { chipDate, daysAgo } from '@/lib/dates';
import { previewBalance, type BalancePreview } from '@/lib/expensePreview';
import { CURRENCY_SYMBOL, decimalMark, formatMoney, parseMoneyInput, pressAmountKey, toInputText, type AmountKey, type Currency } from '@/lib/money';
import { splitShares, type SplitMode } from '@/lib/splits';
import { AddHeader } from './AddModes';
import { Avatar } from './Avatar';
import { Choice } from './Capture';
import { Chip } from './Form';
import { Icon } from './Icon';
import { useReduceMotion } from './motion';
import { PressScale } from './Press';
import { NavButton } from './Screen';
import { BottomSheet } from './Sheet';
import { font, space, touch, type CategoryId } from './tokens';
import { makeStyles, useTheme, type Theme } from './theme';
import { useI18n, type Messages } from '@/i18n';

const PCT_CHIPS = [30, 40, 50, 60, 70];

interface ExpenseFormProps {
  /** Shown as the header when editing; a new expense shows Escribir · Escanear · Dictar instead (`mode`). */
  title: string;
  mode?: 'write';
  saveLabel: string;
  couple: Couple;
  /** Pre-fills the form when editing. */
  initial?: Expense;
  /** Pre-fills a new expense (from Dictar, or Escanear's "Editar"). */
  draft?: Partial<ExpenseInput>;
  saving: boolean;
  error?: string | null;
  /** `preview` is what the form said under it when saved, for «¡Gasto guardado!». */
  onSave: (input: ExpenseInput, preview: BalancePreview) => void;
}

/** The balance after this expense, in words (V3-Nuevo's line next to the dates, and «¡Gasto guardado!»). */
export function previewWords(m: Messages, p: BalancePreview, partnerName: string, currency: Currency): string {
  const t = m.expenseForm;
  const fmt = (n: number) => formatMoney(n, currency);
  switch (p.kind) {
    case 'empty':
      return t.typeAmount;
    case 'unchanged':
      return t.previewNone;
    case 'even':
      return t.previewEven;
    case 'owedToYou':
      return t.previewOwedAfter(partnerName, fmt(p.amountMinor));
    case 'youOwe':
      return t.previewYouOweAfter(fmt(p.amountMinor), partnerName);
    case 'addsOwedToYou':
      return t.previewOwedToYou(partnerName, fmt(p.amountMinor));
    case 'addsYouOwe':
      return t.previewYouOwe(fmt(p.amountMinor), partnerName);
  }
}

/** Who will owe whom, by colour as well as in words: the words always say it. */
export function previewColor(color: Theme['color'], p: BalancePreview): string {
  if (p.kind === 'owedToYou' || p.kind === 'addsOwedToYou') return color.positiveText;
  if (p.kind === 'youOwe' || p.kind === 'addsYouOwe') return color.negative;
  return color.textSecondary;
}

// 06 · Nuevo gasto (V3-Nuevo), also Editar gasto: the amount large on top, typed on the app's own number pad; the
// description under it; categories in one row that scrolls; who paid as two circles and the split behind a button
// (its options in a sheet); Hoy · Ayer · Anteayer with the balance it leaves; the pad and Guardar gasto at the bottom.
export function ExpenseForm({ title, mode, saveLabel, couple, initial, draft: prefill, saving, error, onSave }: ExpenseFormProps) {
  const { m } = useI18n();
  const { color, type, categories } = useTheme();
  const styles = useStyles();
  const balance = useMyBalance();
  const { me, partner, currency } = couple;
  const t = m.expenseForm;
  const start = initial ?? prefill;
  const [amountText, setAmountText] = useState(start?.amountMinor ? toInputText(start.amountMinor, currency) : '');
  const [description, setDescription] = useState(start?.description ?? '');
  const [paidBy, setPaidBy] = useState(start?.paidBy || me.id);
  const [category, setCategory] = useState<CategoryId>(start?.category ?? 'super');
  // New expenses start from the couple's default (Ajustes › División predeterminada).
  const [splitMode, setSplitMode] = useState<SplitMode>(start?.splitMode ?? couple.defaultSplit);
  // The chips read "my share"; the database stores the payer's percentage.
  const [myPct, setMyPct] = useState(() => {
    if (start?.splitMode !== 'pct' || start.splitPct == null) return couple.myDefaultPct;
    return (start.paidBy || me.id) === me.id ? start.splitPct : 100 - start.splitPct;
  });
  const [spentOn, setSpentOn] = useState(start?.spentOn ?? daysAgo(0));
  const [splitSheet, setSplitSheet] = useState(false);
  // While the description has the system keyboard, the number pad steps aside.
  const [typing, setTyping] = useState(false);

  const amountMinor = parseMoneyInput(amountText, currency);
  const payerPct = paidBy === me.id ? myPct : 100 - myPct;
  const draft = { paidBy, amountMinor, splitMode, splitPct: splitMode === 'pct' ? payerPct : null };
  const preview = previewBalance(draft, me.id, balance.data, initial);
  const payerName = paidBy === me.id ? me.name : partner.name;
  const otherName = paidBy === me.id ? partner.name : me.name;
  const canSave = amountMinor > 0 && !saving;

  const fmt = (n: number) => formatMoney(n, currency);
  const splitOptions: { id: SplitMode; title: string; sub: string; short: string }[] = [
    {
      id: 'half',
      title: t.half,
      sub: amountMinor > 0 ? t.halfEach(fmt(splitShares({ ...draft, splitMode: 'half' }).partner)) : t.halfEachEmpty,
      short: t.half,
    },
    { id: 'pct', title: t.pct, sub: `${me.name} ${myPct} % · ${partner.name} ${100 - myPct} %`, short: t.splitPctShort(myPct, 100 - myPct) },
    { id: 'other', title: t.other(otherName), sub: t.otherDetail(otherName, payerName), short: t.splitOtherShort(otherName) },
    { id: 'personal', title: t.personal(payerName), sub: t.personalDetail, short: t.splitPersonalShort },
  ];
  const split = splitOptions.find((o) => o.id === splitMode) ?? splitOptions[0];

  const pctChips = PCT_CHIPS.includes(myPct) ? PCT_CHIPS : [...PCT_CHIPS, myPct].sort((a, b) => a - b);
  const dateChips = [daysAgo(0), daysAgo(1), daysAgo(2)];
  if (!dateChips.includes(spentOn)) dateChips.push(spentOn);
  const dayLabel = (iso: string) => (iso === daysAgo(2) ? t.dayBeforeYesterday : chipDate(iso));

  const mark = decimalMark(currency);
  const digit = (k: '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9') => ({ key: k as AmountKey, label: k, a11y: k, quiet: false });
  const keys = [
    ...(['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const).map(digit),
    // COP has no decimals: its spare key adds three zeros instead.
    mark ? { key: 'dec' as AmountKey, label: mark, a11y: mark === ',' ? t.keyComma : t.keyPoint, quiet: true } : { key: '000' as AmountKey, label: '000', a11y: t.keyThousand, quiet: true },
    digit('0'),
    { key: 'del' as AmountKey, label: '', a11y: t.keyDelete, quiet: true },
  ];

  const save = () => {
    if (!canSave) return;
    onSave(
      {
        id: initial?.id,
        paidBy,
        amountMinor,
        category,
        description: description.trim() || categories[category].name,
        spentOn,
        splitMode,
        splitPct: splitMode === 'pct' ? payerPct : null,
      },
      preview,
    );
  };

  const categoryIds = Object.keys(categories) as CategoryId[];
  const symbol = CURRENCY_SYMBOL[currency];
  // € after the figure (as it's written in Spain and Germany); $ and US$ before.
  const symbolAfter = currency === 'EUR';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.headerWrap}>
          {mode ? (
            <AddHeader mode={mode} />
          ) : (
            <View style={styles.header}>
              <PressScale accessibilityRole="button" accessibilityLabel={m.ui.close} onPress={() => router.back()} style={styles.roundButton}>
                <Icon name="close" size={18} color={color.ink} />
              </PressScale>
              <Text style={[type.bar, styles.title]} accessibilityRole="header" numberOfLines={1}>
                {title}
              </Text>
              <View style={styles.roundSpacer} />
            </View>
          )}
        </View>

        <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* The amount, typed on the pad below and read out whole; the caret blinks (holds still with Reduce Motion). */}
          <View
            style={styles.amountRow}
            accessible
            accessibilityLabel={t.amountNow(amountMinor > 0 ? fmt(amountMinor) : t.typeAmount)}
            accessibilityLiveRegion="polite"
          >
            {!symbolAfter && <Text style={styles.symbol}>{symbol}</Text>}
            <Text style={[styles.amount, !amountText && { color: color.textTertiary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
              {amountText || '0'}
            </Text>
            {!typing && <Caret />}
            {symbolAfter && <Text style={styles.symbol}>{symbol}</Text>}
          </View>
          <TextInput
            accessibilityLabel={t.description}
            value={description}
            onChangeText={setDescription}
            onFocus={() => setTyping(true)}
            onBlur={() => setTyping(false)}
            placeholder={t.descriptionPlaceholder}
            placeholderTextColor={color.textTertiary}
            maxLength={80}
            returnKeyType="done"
            style={styles.description}
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.catScroll}
            contentContainerStyle={styles.cats}
            accessibilityRole="radiogroup"
            accessibilityLabel={t.category}
            keyboardShouldPersistTaps="handled"
          >
            {categoryIds.map((id) => {
              const on = category === id;
              return (
                <PressScale
                  key={id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={categories[id].name}
                  onPress={() => setCategory(id)}
                  style={[styles.cat, on && styles.inkOn]}
                >
                  <Text style={[styles.catText, { color: on ? color.onPrimary : color.ink }]} numberOfLines={1}>
                    {categories[id].name}
                  </Text>
                </PressScale>
              );
            })}
          </ScrollView>

          <View style={styles.pair}>
            <View style={styles.payers} accessibilityRole="radiogroup" accessibilityLabel={t.whoPaid}>
              <Text style={styles.payersLabel} aria-hidden>
                {t.paid}
              </Text>
              {[me, partner].map((p) => {
                const on = paidBy === p.id;
                return (
                  <PressScale
                    key={p.id || 'partner'}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on, disabled: !p.id }}
                    accessibilityLabel={t.paidBy(p.name)}
                    accessibilityHint={p.id ? undefined : t.partnerNotYet}
                    // Until the partner joins they have no account, so only you can be the payer.
                    disabled={!p.id}
                    onPress={() => setPaidBy(p.id)}
                    style={[styles.payer, on && styles.payerOn, { opacity: !p.id ? 0.3 : on ? 1 : 0.55 }]}
                  >
                    <Avatar name={p.name} isMe={p.id === me.id} avatar={p.avatar} size={38} />
                  </PressScale>
                );
              })}
            </View>
            <PressScale
              accessibilityRole="button"
              accessibilityLabel={t.splitA11y(split.title)}
              accessibilityState={{ expanded: splitSheet }}
              onPress={() => setSplitSheet(true)}
              style={styles.splitButton}
            >
              <Text style={styles.splitText} numberOfLines={1}>
                {split.short}
              </Text>
              <View style={styles.chevron} aria-hidden>
                <Icon name="forward" size={14} color={color.ink} />
              </View>
            </PressScale>
          </View>

          <View style={styles.dates}>
            <View style={styles.dateChips} accessibilityRole="radiogroup" accessibilityLabel={t.date}>
              {dateChips.map((d) => (
                <Chip key={d} label={dayLabel(d)} selected={spentOn === d} onPress={() => setSpentOn(d)} />
              ))}
            </View>
            <Text style={[styles.preview, { color: previewColor(color, preview) }]} accessibilityLiveRegion="polite">
              {previewWords(m, preview, partner.name, currency)}
            </Text>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          {error ? (
            <Text style={[styles.error, { color: color.negative }]} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}
          {!typing && (
            <View style={styles.pad} accessibilityLabel={t.keypad} role="group">
              {keys.map((k) => (
                <PressScale
                  key={k.key}
                  accessibilityRole="button"
                  accessibilityLabel={k.a11y}
                  onPress={() => setAmountText((text) => pressAmountKey(text, k.key, currency))}
                  style={[styles.key, k.quiet && styles.keyQuiet]}
                >
                  {k.key === 'del' ? <Icon name="backspace" size={24} color={color.ink} /> : <Text style={styles.keyText}>{k.label}</Text>}
                </PressScale>
              ))}
            </View>
          )}
          <NavButton label={saving ? t.saving : amountMinor > 0 ? saveLabel : t.typeAmount} onPress={save} disabled={!canSave} />
        </View>
      </KeyboardAvoidingView>

      <BottomSheet visible={splitSheet} onClose={() => setSplitSheet(false)} title={t.howSplit} closeButton={false} onBackground>
        <View style={styles.sheetBody} accessibilityRole="radiogroup">
          {splitOptions.map((o) => (
            <Choice key={o.id} title={o.title} detail={o.sub} selected={splitMode === o.id} onPress={() => setSplitMode(o.id)} />
          ))}
          {splitMode === 'pct' && (
            <View style={styles.pctBlock}>
              <Text style={[type.label, { color: color.textSecondary }]}>{t.pctOf(me.name)}</Text>
              <View style={styles.pcts} accessibilityRole="radiogroup" accessibilityLabel={t.pctOf(me.name)}>
                {pctChips.map((p) => (
                  <PressScale
                    key={p}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: myPct === p }}
                    accessibilityLabel={`${p} %`}
                    onPress={() => setMyPct(p)}
                    style={[styles.pct, myPct === p && styles.inkOn]}
                  >
                    <Text style={[styles.catText, { color: myPct === p ? color.onPrimary : color.ink }]}>{p} %</Text>
                  </PressScale>
                ))}
              </View>
            </View>
          )}
          <View style={{ marginTop: space[1] }}>
            <NavButton label={t.done} onPress={() => setSplitSheet(false)} />
          </View>
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

/** The amount's caret: blinks once a second, holds still with Reduce Motion. */
function Caret() {
  const reduce = useReduceMotion();
  const styles = useStyles();
  const [blink] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduce) {
      blink.setValue(1);
      return;
    }
    const native = Platform.OS !== 'web';
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 0, duration: 0, delay: 500, easing: Easing.linear, useNativeDriver: native }),
        Animated.timing(blink, { toValue: 1, duration: 0, delay: 500, easing: Easing.linear, useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduce, blink]);
  return <Animated.View style={[styles.caret, { opacity: blink }]} aria-hidden />;
}

/**
 * Roughly the width of a typed amount at the hero figure size (60 px): tabular digits ≈ 0.6 em, the grouping and
 * decimal marks ≈ 0.3 em; never under one digit. Saldar's amount field sizes itself with it.
 */
export function amountWidth(text: string) {
  const marks = (text.match(/[.,]/g) ?? []).length;
  return Math.max(text.length - marks, 1) * 36 + marks * 18 + 8;
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.background },
  flex: { flex: 1 },
  headerWrap: { paddingHorizontal: space[5], paddingTop: space[1] },
  header: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space[2] },
  roundButton: { width: touch, height: touch, borderRadius: touch / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  roundSpacer: { width: touch, height: touch },
  title: { flex: 1, textAlign: 'center' },
  content: { paddingHorizontal: space[5], paddingTop: 22, paddingBottom: space[3], gap: space[2] },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 66 },
  amount: { ...type.figureHero, fontSize: 64, lineHeight: 66, flexShrink: 1 },
  caret: { width: 3, height: 50, borderRadius: 1.5, backgroundColor: color.ink },
  symbol: { fontFamily: font.bodyMedium, fontSize: 28, color: color.textSecondary },
  // Centred and without a box, as in V3-Nuevo; the placeholder says what goes there.
  description: { ...type.body, alignSelf: 'center', width: '80%', maxWidth: 280, height: touch, textAlign: 'center', color: color.ink, padding: 0 },
  catScroll: { marginHorizontal: -space[5], flexGrow: 0 },
  cats: { paddingHorizontal: space[5], gap: 6 },
  cat: { height: touch, paddingHorizontal: 14, borderRadius: touch / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  inkOn: { backgroundColor: color.ink },
  catText: { fontFamily: font.bodySemi, fontSize: 14 },
  pair: { flexDirection: 'row', gap: space[2] },
  payers: { flex: 1, minWidth: 0, height: 54, borderRadius: 27, backgroundColor: color.surface, padding: 3, flexDirection: 'row', alignItems: 'center', gap: 4 },
  payersLabel: { fontFamily: font.body, fontSize: 12, color: color.textSecondary, paddingLeft: 10, paddingRight: 2 },
  // A 2 px gap and a 2 px ink ring around the one who paid: the ring, not the colour, says which.
  payer: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  payerOn: { borderColor: color.ink },
  splitButton: {
    flex: 1.2,
    minWidth: 0,
    height: 54,
    borderRadius: 27,
    backgroundColor: color.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingLeft: space[4],
    paddingRight: 14,
  },
  splitText: { fontFamily: font.bodySemi, fontSize: 14, color: color.ink, flexShrink: 1 },
  chevron: { transform: [{ rotate: '90deg' }] },
  // The line wraps under the chips when they leave it less than ~110 px (a fourth chip, longer words in English).
  dates: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, rowGap: space[2] },
  dateChips: { flexDirection: 'row', gap: 6 },
  preview: { flexGrow: 1, flexBasis: 110, fontFamily: font.bodySemi, fontSize: 13, lineHeight: 16, textAlign: 'right' },
  footer: { paddingHorizontal: 12, paddingBottom: space[3], paddingTop: space[1], gap: 10 },
  error: { ...type.label, fontFamily: font.bodyBold, textAlign: 'center' },
  pad: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  key: { width: '32%', flexGrow: 1, height: 56, borderRadius: 16, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  keyQuiet: { backgroundColor: 'transparent' },
  keyText: { fontFamily: font.bodyMedium, fontSize: 24, color: color.ink },
  sheetBody: { gap: space[2] },
  pctBlock: { gap: 6, paddingHorizontal: space[1], marginTop: space[1] },
  pcts: { flexDirection: 'row', gap: 6 },
  pct: { flex: 1, height: touch, borderRadius: touch / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
}));
