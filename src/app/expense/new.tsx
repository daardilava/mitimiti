import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCouple, useUpsertExpense, type Couple, type ExpenseInput } from '@/api/expenses';
import { chipDate, daysAgo } from '@/lib/dates';
import { takeDraft, useDraftStore } from '@/lib/draftStore';
import { readDraft as validDraft } from '@/lib/expenseDraft';
import type { BalancePreview } from '@/lib/expensePreview';
import { formatMoney } from '@/lib/money';
import { Confetti } from '@/ui/Confetti';
import { ExpenseForm, previewColor, previewWords } from '@/ui/ExpenseForm';
import { hapticSuccess } from '@/ui/haptics';
import { Miti } from '@/ui/Miti';
import { Loading, NavButton } from '@/ui/Screen';
import { font, space } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

type Saved = { input: ExpenseInput; preview: BalancePreview };

// 06 · Nuevo gasto (V3-Nuevo), from the tab bar's + and the Escribir tab. From Dictar and Escanear (Editar) it starts
// from their draft, handed over through src/lib/draftStore.ts, and remembers how it began. Once saved, «¡Gasto
// guardado!» says how the balance stands; Agregar otro gasto starts a clean form.
export default function NewExpense() {
  const { m } = useI18n();
  const couple = useCouple();
  const save = useUpsertExpense();
  // A draft handed over by Dictar / Escanear: read once (pure, so StrictMode's second call sees the same), cleared after.
  const [handed] = useState(() => useDraftStore.getState().pending);
  useEffect(() => {
    if (handed) takeDraft();
  }, [handed]);
  const [round, setRound] = useState(0);
  const [saved, setSaved] = useState<Saved | null>(null);
  // Only the first form starts from the handed draft; Agregar otro gasto starts empty.
  const draft = handed && round === 0 ? validDraft(handed.draft) : undefined;
  const source = round === 0 ? handed?.source : undefined;

  if (!couple.data) return <Loading title={m.expense.newTitle} error={couple.error} />;
  if (saved) {
    return (
      <ExpenseSaved
        couple={couple.data}
        saved={saved}
        onAgain={() => {
          save.reset();
          setSaved(null);
          setRound((r) => r + 1);
        }}
      />
    );
  }

  return (
    <ExpenseForm
      key={round}
      mode="write"
      title={m.expense.newTitle}
      saveLabel={m.expenseForm.save}
      couple={couple.data}
      draft={draft}
      saving={save.isPending}
      error={save.error ? m.expense.saveFailed : null}
      onSave={(input, preview) =>
        save.mutate({ ...input, source }, {
          onSuccess: () => {
            hapticSuccess();
            setSaved({ input, preview });
          },
        })
      }
    />
  );
}

/** «¡Gasto guardado!» (V3-Nuevo): Miti happy under a little confetti, what was saved, and the balance it leaves. */
function ExpenseSaved({ couple, saved, onAgain }: { couple: Couple; saved: Saved; onAgain: () => void }) {
  const { m } = useI18n();
  const { color, type, categories } = useTheme();
  const styles = useStyles();
  const t = m.expenseForm;
  const { input, preview } = saved;
  const day = input.spentOn === daysAgo(2) ? t.dayBeforeYesterday : chipDate(input.spentOn);
  const line = t.savedLine(categories[input.category].name, formatMoney(input.amountMinor, couple.currency), day.toLowerCase());

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Confetti />
      <View style={styles.middle}>
        <Miti size={130} face="feliz" animated />
        <Text style={[type.heading, styles.title]} accessibilityRole="header">
          {t.savedTitle}
        </Text>
        <Text style={styles.line}>{line}</Text>
        <View style={styles.effect}>
          <Text style={[styles.effectText, { color: previewColor(color, preview) }]}>{previewWords(m, preview, couple.partner.name, couple.currency)}</Text>
        </View>
      </View>
      <View style={styles.actions}>
        <NavButton label={t.savedHome} onPress={() => router.dismissTo('/')} />
        <NavButton label={t.savedAgain} kind="secondary" onPress={onAgain} />
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.background },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space[6] },
  title: { marginTop: 18, fontSize: 30, lineHeight: 36, textAlign: 'center' },
  line: { ...type.body, marginTop: 6, color: color.textSecondary, textAlign: 'center' },
  effect: { marginTop: 10, borderRadius: 18, paddingVertical: space[3], paddingHorizontal: space[4], backgroundColor: color.surface },
  effectText: { fontFamily: font.bodySemi, fontSize: 15, textAlign: 'center' },
  actions: { paddingHorizontal: space[5], paddingBottom: space[3], gap: 10 },
}));
