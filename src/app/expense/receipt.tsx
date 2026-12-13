import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMyBalance } from '@/api/balance';
import { deleteExpense, forgetExpense, useCouple, useUpsertExpense, type Couple } from '@/api/expenses';
import { daysAgo } from '@/lib/dates';
import { handDraft, setReceipt, useDraftStore } from '@/lib/draftStore';
import { CURRENCIES, formatMoney, toDecimalText } from '@/lib/money';
import { canUseTotal, draftFromReading, type ReceiptReading } from '@/lib/receiptDraft';
import { previewBalance } from '@/lib/expensePreview';
import { splitShares, type SplitMode } from '@/lib/splits';
import { Choice, Sheet, splitLabel } from '@/ui/Capture';
import { Avatar } from '@/ui/Avatar';
import { Callout } from '@/ui/Form';
import { hapticSuccess } from '@/ui/haptics';
import { Icon, type IconName } from '@/ui/Icon';
import { Loading, NavButton } from '@/ui/Screen';
import { showToast } from '@/ui/Toast';
import { PressScale } from '@/ui/Press';
import { font, space, touch, type CategoryId } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

const PCT_CHIPS = [30, 40, 50, 60, 70];
/** A receipt older than this (in days) gets «Fecha antigua · ¿usar hoy?». */
const OLD_DAYS = 30;

// Escanear › Revisar gasto (V3-Recibo; docs/PLAN.md › Scan + Dictate): the receipt as read, then its date, category,
// who paid and how it's split (each a row that opens its sheet), and what the balance will be. Agregar gasto saves through useUpsertExpense like every expense; Editar opens the form with
// the same draft. The preview uses splits.ts (the same math as SQL) on top of balance_view: no new money math here.
export default function Receipt() {
  const { m } = useI18n();
  const couple = useCouple();
  const balance = useMyBalance();
  const reading = useDraftStore((s) => s.receipt);
  const { color, type } = useTheme();
  const styles = useStyles();

  if (!reading) {
    return (
      <SafeAreaView style={[styles.safe, { justifyContent: 'center', padding: space[5], gap: space[4] }]}>
        <Text style={[type.body, { color: color.textSecondary, textAlign: 'center' }]}>{m.capture.receipt.gone}</Text>
        <NavButton label={m.capture.locked.write} onPress={() => router.replace('/expense/new')} />
      </SafeAreaView>
    );
  }
  if (!couple.data || balance.data === undefined) return <Loading title={m.capture.receipt.title} error={couple.error ?? balance.error} />;
  return <Review reading={reading} couple={couple.data} net={balance.data} />;
}

function Review({ reading, couple, net }: { reading: ReceiptReading; couple: Couple; net: number }) {
  const { m, d } = useI18n();
  const { color, type, categories } = useTheme();
  const styles = useStyles();
  const client = useQueryClient();
  const save = useUpsertExpense();
  const t = m.capture.receipt;
  const { me, partner } = couple;
  const today = daysAgo(0);

  const [paidBy, setPaidBy] = useState(me.id);
  const [splitMode, setSplitMode] = useState<SplitMode>(couple.defaultSplit);
  // Like the form: the chips read my share; the stored percentage is the payer's.
  const [myPct, setMyPct] = useState(couple.myDefaultPct);
  const [category, setCategory] = useState<CategoryId>(reading.category);
  const [useToday, setUseToday] = useState(false);
  const [picker, setPicker] = useState<'payer' | 'split' | 'category' | 'date' | null>(null);

  const payerPct = paidBy === me.id ? myPct : 100 - myPct;
  const choice = { paidBy, splitMode, splitPct: splitMode === 'pct' ? payerPct : null };
  const read = draftFromReading(reading, today, choice);
  const draft = { ...read, category, spentOn: useToday ? today : (read.spentOn ?? today) };
  const usable = canUseTotal(reading);
  const receiptDate = reading.date ? `${d.shortDate(reading.date)} ${reading.date.slice(0, 4)}` : null;
  const old = !!reading.date && !useToday && reading.date < daysAgo(OLD_DAYS);

  // ─── Amounts as printed, in the receipt's currency ───
  const knownForeign = reading.foreignCurrency !== null && CURRENCIES.some((c) => c === reading.foreignCurrency);
  const unknownForeign = reading.foreignCurrency !== null && !knownForeign;
  const fmt = (minor: number) => (unknownForeign ? `${toDecimalText(minor, reading.currency, ',')} ${reading.foreignCurrency}` : formatMoney(minor, reading.currency));
  const own = (n: number) => formatMoney(n, couple.currency);
  const total =
    reading.totalMinor !== null ? fmt(reading.totalMinor) : unknownForeign && reading.totalText ? `${reading.totalText} ${reading.foreignCurrency}` : t.totalUnread;

  // ─── The balance after this expense: balance_view + splits.ts (src/lib/expensePreview.ts) ───
  const preview = usable && draft.amountMinor ? previewBalance({ paidBy, amountMinor: draft.amountMinor, splitMode, splitPct: choice.splitPct }, me.id, net) : null;

  const payerName = paidBy === me.id ? me.name : partner.name;
  const otherName = paidBy === me.id ? partner.name : me.name;
  const each = splitMode === 'half' && draft.amountMinor ? ` · ${t.each(own(splitShares({ paidBy, amountMinor: draft.amountMinor, splitMode }).partner))}` : '';
  const splitText = splitLabel(m, couple, paidBy, splitMode, choice.splitPct);
  const dateText = useToday || !reading.date ? d.chipDate(draft.spentOn) : receiptDate!;

  const edit = () => {
    handDraft(draft, 'receipt');
    setReceipt(null);
    router.replace('/expense/new');
  };

  const undo = async (id: string) => {
    try {
      await deleteExpense(id);
      await forgetExpense(client, id);
      showToast(m.entry.toast.undone);
    } catch {
      showToast(m.entry.toast.undoFailed);
    }
  };

  const add = () => {
    if (!usable || !draft.amountMinor || save.isPending) return;
    save.mutate(
      {
        paidBy,
        amountMinor: draft.amountMinor,
        category,
        description: draft.description || categories[category].name,
        spentOn: draft.spentOn,
        splitMode,
        splitPct: choice.splitPct,
        source: 'receipt',
      },
      {
        onSuccess: (saved) => {
          hapticSuccess();
          setReceipt(null);
          router.back();
          showToast(m.entry.toast.added(saved.description, formatMoney(saved.amountMinor, couple.currency)), [
            { label: m.entry.toast.undo, onPress: () => void undo(saved.id) },
            { label: m.entry.toast.edit, onPress: () => router.push({ pathname: '/expense/[id]/edit', params: { id: saved.id } }) },
          ]);
        },
      },
    );
  };

  const close = () => setPicker(null);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <PressScale accessibilityRole="button" accessibilityLabel={m.ui.back} onPress={() => router.replace('/expense/scan')} style={styles.round}>
          <Icon name="back" size={18} color={color.ink} />
        </PressScale>
        <Text style={[type.bar, styles.title]} accessibilityRole="header" numberOfLines={1}>
          {t.title}
        </Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.readRow}>
          <View style={styles.readChip}>
            <Icon name="sparkle" size={12} color={color.onPrimary} />
            <Text style={styles.readText} numberOfLines={1}>
              {t.chip}
            </Text>
          </View>
          <PressScale accessibilityRole="button" accessibilityLabel={t.retake} onPress={() => router.replace('/expense/scan')} style={styles.retake}>
            <Text style={[type.label, { color: color.ink }]}>{t.retake}</Text>
          </PressScale>
        </View>

        {/* The paper receipt: white with dark print in both modes (onHero / hero, checked in tokens.test.ts). */}
        <View>
          <View style={styles.receipt} accessible accessibilityLabel={[reading.merchant, receiptDate, total].filter(Boolean).join('. ')}>
            <View style={styles.line}>
              <Text style={[styles.merchant, { flex: 1 }]} numberOfLines={2}>
                {reading.merchant ?? ''}
              </Text>
              <Text style={styles.mono}>{receiptDate ?? t.noDate}</Text>
            </View>
            {reading.items.length > 0 && <View style={styles.dashed} />}
            {reading.items.map((item, i) => (
              <View key={`${i}-${item.name}`} style={styles.line}>
                <Text style={[styles.mono, styles.print, { flex: 1 }]}>{t.line(String(item.qty), item.name)}</Text>
                <Text style={[styles.mono, styles.print]}>{item.totalMinor !== null ? fmt(item.totalMinor) : '—'}</Text>
              </View>
            ))}
            <View style={styles.dashed} />
            <View style={[styles.line, { alignItems: 'flex-end' }]}>
              <Text style={[styles.mono, styles.print, { fontFamily: font.bodyBold }]}>{t.total.toUpperCase()}</Text>
              <Text style={[styles.total, styles.tabular]} adjustsFontSizeToFit numberOfLines={1}>
                {total}
              </Text>
            </View>
          </View>
          <View style={styles.tear} aria-hidden>
            {Array.from({ length: 24 }, (_, i) => (
              <View key={i} style={styles.tooth} />
            ))}
          </View>
        </View>

        {!reading.itemsMatchTotal && <Callout icon="doc" tone="neutral">{t.mismatch}</Callout>}
        {reading.foreignCurrency ? (
          <Callout icon="globe" tone="neutral">{t.foreign(reading.foreignCurrency, couple.currency)}</Callout>
        ) : reading.totalMinor === null ? (
          <Callout icon="doc" tone="neutral">{t.noTotal}</Callout>
        ) : null}

        <View style={styles.rows}>
          <Row icon="calendar" label={t.date} value={dateText} note={old ? t.oldDate : undefined} onPress={() => setPicker('date')} />
          <Row icon={categories[category].icon as IconName} label={t.category} value={categories[category].name} onPress={() => setPicker('category')} />
          <Row
            lead={<Avatar name={payerName} isMe={paidBy === me.id} avatar={paidBy === me.id ? me.avatar : partner.avatar} size={34} />}
            label={t.paid}
            value={payerName}
            onPress={() => setPicker('payer')}
          />
          <Row icon="swap" label={t.split} value={splitText} extra={each} onPress={() => setPicker('split')} />
        </View>

        {preview && preview.kind !== 'empty' && (
          <View style={styles.after} accessible accessibilityLiveRegion="polite">
            {preview.kind === 'owedToYou' || preview.kind === 'youOwe' ? (
              <>
                <Text style={styles.afterLead}>{preview.kind === 'owedToYou' ? t.lead(partner.name) : t.leadYouOwe(partner.name)}</Text>
                <Text style={styles.afterAmount}>{own(preview.amountMinor)}</Text>
              </>
            ) : (
              <Text style={styles.afterLead}>{preview.kind === 'even' ? t.even : t.noChange}</Text>
            )}
          </View>
        )}
        {save.isError && (
          <Text style={[type.label, { textAlign: 'center', color: color.negative }]} accessibilityRole="alert">
            {t.saveFailed}
          </Text>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {usable ? (
          <>
            <PressScale accessibilityRole="button" accessibilityLabel={t.editA11y} onPress={edit} style={styles.edit}>
              <Icon name="edit" size={18} color={color.ink} />
              <Text style={[type.row, { fontSize: 15 }]}>{t.edit}</Text>
            </PressScale>
            <View style={{ flex: 1 }}>
              <NavButton label={save.isPending ? t.saving : t.add} loading={save.isPending} onPress={add} />
            </View>
          </>
        ) : (
          <View style={{ flex: 1 }}>
            <NavButton label={t.writeAmount} onPress={edit} />
          </View>
        )}
      </View>

      <Sheet visible={picker === 'date'} title={t.pickDate} onClose={close}>
        {receiptDate && <Choice title={t.dateReceipt(receiptDate)} selected={!useToday} onPress={() => (setUseToday(false), close())} />}
        <Choice title={t.dateToday} detail={d.shortDate(today)} selected={useToday || !reading.date} onPress={() => (setUseToday(true), close())} />
      </Sheet>

      <Sheet visible={picker === 'category'} title={t.pickCategory} onClose={close}>
        {(Object.keys(categories) as CategoryId[]).map((id) => (
          <Choice key={id} title={categories[id].name} selected={category === id} onPress={() => (setCategory(id), close())} />
        ))}
      </Sheet>

      <Sheet visible={picker === 'payer'} title={t.pickPayer} onClose={close}>
        {[me, partner].map((p) => (
          <Choice
            key={p.id || 'partner'}
            title={p.name}
            detail={p.id ? undefined : m.expenseForm.partnerNotYet}
            selected={paidBy === p.id}
            // Until the partner joins they have no account, so only you can be the payer (same as the form).
            disabled={!p.id}
            onPress={() => (setPaidBy(p.id), close())}
          />
        ))}
      </Sheet>

      <Sheet visible={picker === 'split'} title={t.pickSplit} onClose={close}>
        <Choice
          title={m.expenseForm.half}
          detail={draft.amountMinor ? m.expenseForm.halfEach(own(splitShares({ paidBy, amountMinor: draft.amountMinor, splitMode: 'half' }).partner)) : m.expenseForm.halfEachEmpty}
          selected={splitMode === 'half'}
          onPress={() => (setSplitMode('half'), close())}
        />
        <Choice title={m.expenseForm.pct} detail={m.capture.dictate.pct(me.name, String(myPct), partner.name, String(100 - myPct))} selected={splitMode === 'pct'} onPress={() => setSplitMode('pct')} />
        {splitMode === 'pct' && (
          <View style={styles.pctBlock}>
            <Text style={[type.label, { color: color.textSecondary }]}>{m.expenseForm.pctOf(me.name)}</Text>
            <View style={styles.pcts} accessibilityRole="radiogroup" accessibilityLabel={m.expenseForm.pctOf(me.name)}>
              {(PCT_CHIPS.includes(myPct) ? PCT_CHIPS : [...PCT_CHIPS, myPct].sort((a, b) => a - b)).map((p) => (
                <PressScale
                  key={p}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: myPct === p }}
                  accessibilityLabel={`${p} %`}
                  onPress={() => setMyPct(p)}
                  style={[styles.pct, myPct === p && { backgroundColor: color.ink }]}
                >
                  <Text style={[type.label, { fontSize: 14, color: myPct === p ? color.onPrimary : color.ink }]}>{p} %</Text>
                </PressScale>
              ))}
            </View>
          </View>
        )}
        <Choice title={m.expenseForm.other(otherName)} detail={m.expenseForm.otherDetail(otherName, payerName)} selected={splitMode === 'other'} onPress={() => (setSplitMode('other'), close())} />
        <Choice title={m.expenseForm.personal(payerName)} detail={m.expenseForm.personalDetail} selected={splitMode === 'personal'} onPress={() => (setSplitMode('personal'), close())} />
      </Sheet>
    </SafeAreaView>
  );
}

/** One row of V3-Recibo: an ink circle with its icon (or the payer's circle), the label, the value and ›. */
function Row({ icon, lead, label, value, extra, note, onPress }: { icon?: IconName; lead?: ReactNode; label: string; value: string; extra?: string; note?: string; onPress: () => void }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const full = [value + (extra ?? ''), note].filter(Boolean).join('. ');
  return (
    <PressScale accessibilityRole="button" accessibilityLabel={m.capture.receipt.rowA11y(label, full)} onPress={onPress} scaleTo={0.98} style={styles.row}>
      {lead ?? (
        <View style={styles.rowIcon}>
          <Icon name={icon ?? 'dots'} size={16} color={color.onPrimary} />
        </View>
      )}
      <Text style={[type.label, { fontFamily: font.body, color: color.textSecondary, flex: 1 }]}>{label}</Text>
      <View style={styles.rowValue}>
        <Text style={[type.row, { fontSize: 15, textAlign: 'right' }]} numberOfLines={1}>
          {value}
          {extra ? <Text style={[type.label, { fontFamily: font.bodyMedium, color: color.textSecondary }]}>{extra}</Text> : null}
        </Text>
        {note ? <Text style={[type.meta, styles.note]}>{note}</Text> : null}
      </View>
      <Icon name="forward" size={16} color={color.textSecondary} />
    </PressScale>
  );
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.background },
  header: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[2], paddingHorizontal: space[5] },
  round: { width: touch, height: touch, borderRadius: touch / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  spacer: { width: touch, height: touch },
  title: { flex: 1, textAlign: 'center', fontFamily: font.bodySemi },
  content: { paddingHorizontal: space[5], paddingTop: space[2], paddingBottom: space[4], gap: space[3] },
  readRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[2] },
  readChip: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6, height: 26, paddingHorizontal: 10, borderRadius: 13, backgroundColor: color.ink },
  readText: { fontFamily: font.bodySemi, fontSize: 12, color: color.onPrimary, flexShrink: 1 },
  retake: { height: touch, paddingHorizontal: 14, borderRadius: touch / 2, backgroundColor: color.surface2, justifyContent: 'center' },
  receipt: { gap: 10, paddingHorizontal: 18, paddingTop: space[4], paddingBottom: 18, borderTopLeftRadius: 18, borderTopRightRadius: 18, backgroundColor: color.onHero },
  merchant: { fontFamily: font.bodyBold, fontSize: 20, letterSpacing: -0.4, color: color.hero },
  mono: { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }), fontSize: 12, color: color.heroLine },
  print: { fontSize: 13, color: color.hero },
  total: { fontFamily: font.display, fontSize: 34, color: color.hero, flexShrink: 1 },
  dashed: { borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: color.heroLine, opacity: 0.6 },
  // The torn bottom edge: small squares in the background colour, turned 45°, biting into the paper.
  tear: { flexDirection: 'row', justifyContent: 'space-between', height: 7, marginTop: -7, overflow: 'hidden' },
  tooth: { width: 10, height: 10, marginTop: 2, backgroundColor: color.background, transform: [{ rotate: '45deg' }] },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space[3] },
  tabular: { fontVariant: ['tabular-nums'] },
  rows: { gap: space[2] },
  row: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 10, paddingRight: 12, paddingVertical: 6, borderRadius: 18, backgroundColor: color.surface },
  rowIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' },
  rowValue: { flexShrink: 1, alignItems: 'flex-end', maxWidth: '62%' },
  note: { color: color.textSecondary, fontFamily: font.bodySemi, fontSize: 11 },
  // The balance it leaves, on the dark card in both modes (onInk / onHero on hero, in tokens.test.ts).
  after: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3], paddingVertical: space[3], paddingHorizontal: space[4], borderRadius: 18, backgroundColor: color.hero },
  afterLead: { ...type.label, fontFamily: font.body, color: color.onInk, flexShrink: 1 },
  afterAmount: { fontFamily: font.display, fontSize: 20, color: color.onHero, fontVariant: ['tabular-nums'] },
  pctBlock: { gap: 6, paddingHorizontal: space[1] },
  pcts: { flexDirection: 'row', gap: 6 },
  pct: { flex: 1, height: touch, borderRadius: touch / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: space[5], paddingTop: space[2], paddingBottom: space[3] },
  edit: { width: 120, height: 54, borderRadius: 27, borderWidth: 1.5, borderColor: color.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2] },
}));
