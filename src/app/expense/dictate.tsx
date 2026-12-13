import { useLocales } from 'expo-localization';
import { Redirect, router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCouple, type Couple } from '@/api/expenses';
import { usePlan } from '@/api/plan';
import { dictationAvailable, dictationNeedsExplanation, useDictation } from '@/api/voice';
import { daysAgo } from '@/lib/dates';
import { handDraft } from '@/lib/draftStore';
import { formatMoney } from '@/lib/money';
import { parseDictation } from '@/lib/parseDictation';
import { canUse } from '@/lib/premium';
import type { QuickEntryContext } from '@/lib/quickEntry';
import { AddHeader } from '@/ui/AddModes';
import { Avatar } from '@/ui/Avatar';
import { splitLabel } from '@/ui/Capture';
import { Icon } from '@/ui/Icon';
import { Miti } from '@/ui/Miti';
import { useReduceMotion } from '@/ui/motion';
import { PressScale } from '@/ui/Press';
import { NavButton, Loading } from '@/ui/Screen';
import { font, radius, space } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

// Dictar (V3-Dictar; docs/PLAN.md › Scan + Dictate), Premium: speak the expense, see it understood live, stop, and
// the form opens with it filled in. Speech is recognised on the phone (src/api/voice.ts) and read by parseDictation(), offline; no
// audio leaves the phone. Nothing is saved here: the person confirms in the form.
export default function Dictate() {
  const { m } = useI18n();
  const couple = useCouple();
  const { gate } = usePlan();

  if (!couple.data) return <Loading title={m.capture.dictate.title} error={couple.error} />;
  // Free: the paywall instead, never the microphone (also when reached by a link or before the plan had loaded).
  if (!canUse('dictate', gate)) return <Redirect href={{ pathname: '/paywall', params: { from: 'dictate' } }} />;
  return <Listening couple={couple.data} />;
}

type Stage = 'explain' | 'unavailable' | 'live';

function Listening({ couple }: { couple: Couple }) {
  const { m, language } = useI18n();
  const { color, type, categories } = useTheme();
  const styles = useStyles();
  const phoneLocales = useLocales();
  const t = m.capture.dictate;
  const today = daysAgo(0);
  const ctx = useMemo<QuickEntryContext>(() => ({ ...couple, today, language }), [couple, today, language]);

  const [transcript, setTranscript] = useState('');
  const available = useMemo(() => dictationAvailable(), []);
  const [stage, setStage] = useState<Stage | null>(available ? null : 'unavailable');
  const dictation = useDictation(language, phoneLocales.map((l) => l.languageTag), (text) => setTranscript(text));
  const listening = dictation.state === 'listening';
  const result = useMemo(() => (transcript ? parseDictation(transcript, ctx) : null), [transcript, ctx]);

  // Explain the microphone before the first system dialog, then start listening right away.
  useEffect(() => {
    if (!available) return;
    let alive = true;
    dictationNeedsExplanation().then((explain) => {
      if (!alive) return;
      setStage(explain ? 'explain' : 'live');
      if (!explain) void dictation.start();
    });
    return () => {
      alive = false;
    };
    // Once, on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [available]);

  // Listening ended (the stop button, or silence) with something heard: hand the draft to the form.
  const done = useRef(false);
  const wasListening = useRef(false);
  useEffect(() => {
    if (listening) wasListening.current = true;
    else if (wasListening.current && result && !done.current) {
      done.current = true;
      handDraft(result.draft, 'voice');
      router.replace('/expense/new');
    }
  }, [listening, result]);

  const press = () => {
    if (listening) dictation.stop();
    else {
      setTranscript('');
      wasListening.current = false;
      void dictation.start();
    }
  };

  // What was understood so far (V3-Dictar's card): amount, who paid, category · split.
  const understood: { label: string; value: string; payer?: boolean }[] = [];
  if (result) {
    const { heard, draft } = result;
    if (heard.amountMinor !== null) understood.push({ label: m.expenseForm.amount, value: formatMoney(heard.amountMinor, couple.currency) });
    understood.push({ label: m.expenseForm.paid, value: heard.payer === 'me' ? couple.me.name : couple.partner.name, payer: true });
    const mode = draft.splitMode ?? 'half';
    const split = mode === 'half' ? t.halfShort : splitLabel(m, couple, draft.paidBy ?? couple.me.id, mode, draft.splitPct);
    understood.push({ label: t.categorySplit, value: heard.category ? `${categories[heard.category].name} · ${split.toLowerCase()}` : split });
  }
  const payerIsMe = result?.heard.payer === 'me';

  const errorText =
    dictation.error === 'denied' ? m.entry.micDenied : dictation.error === 'none' ? m.entry.micNone : dictation.error === 'failed' ? m.entry.micFailed : null;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <AddHeader mode="dictate" />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {stage === 'unavailable' ? (
          <View style={styles.notice}>
            <Text style={[type.body, { color: color.textSecondary, textAlign: 'center' }]}>{t.unavailable}</Text>
            <NavButton label={m.capture.locked.write} onPress={() => router.replace('/expense/new')} />
          </View>
        ) : stage === 'explain' ? (
          <View style={styles.notice}>
            <Text style={[type.heading, { textAlign: 'center' }]} accessibilityRole="header">
              {m.entry.micTitle}
            </Text>
            <Text style={[type.body, { color: color.textSecondary, textAlign: 'center' }]}>{m.entry.micWhy}</Text>
            <NavButton
              label={m.entry.micContinue}
              onPress={() => {
                setStage('live');
                void dictation.start();
              }}
            />
          </View>
        ) : (
          <>
            <Waves listening={listening} />
            <View style={styles.status} accessibilityLiveRegion="polite">
              <View style={[styles.statusDot, { backgroundColor: listening ? color.partnerText : color.disabled }]} aria-hidden />
              <Text style={[type.label, { color: color.ink }]}>{listening ? t.listening : t.ready}</Text>
            </View>

            {result ? (
              <Text style={styles.transcript} accessibilityLabel={t.heardA11y(result.text)} accessibilityLiveRegion="polite">
                {result.text}
                {listening ? '…' : ''}
              </Text>
            ) : (
              <View style={{ gap: space[2] }}>
                <Text style={[styles.transcript, { color: color.textTertiary }]}>
                  {t.example(formatMoney(couple.currency === 'COP' ? 25000 : 2500, couple.currency), couple.partner.name)}
                </Text>
                <Text style={[type.body, { color: color.textSecondary }]}>{t.prompt}</Text>
              </View>
            )}

            {understood.length > 0 && (
              <View style={styles.card} accessible accessibilityLabel={`${t.chipsA11y}: ${understood.map((u) => `${u.label} ${u.value}`).join(', ')}`}>
                {understood.map((u, i) => (
                  <View key={u.label} style={[styles.cardRow, i < understood.length - 1 && styles.cardLine]}>
                    <Text style={[type.label, { fontFamily: font.body, fontSize: 14, color: color.textSecondary }]}>{u.label}</Text>
                    <View style={styles.cardValue}>
                      {u.payer && <Avatar name={u.value} isMe={payerIsMe} avatar={payerIsMe ? couple.me.avatar : couple.partner.avatar} size={22} />}
                      <Text style={[type.row, { fontSize: u.payer ? 14 : 16, fontFamily: u.payer ? font.bodySemi : font.bodyBold, flexShrink: 1, textAlign: 'right' }]} numberOfLines={2}>
                        {u.value}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
            {result?.foreignCurrency && (
              <Text style={[type.label, styles.note]} accessibilityLiveRegion="polite">
                {t.foreign(result.foreignCurrency, couple.currency)}
              </Text>
            )}
            {errorText && (
              <View style={{ gap: space[2], alignSelf: 'stretch' }}>
                <Text style={[type.label, styles.note]} accessibilityRole="alert">
                  {errorText}
                </Text>
                {dictation.error === 'denied' && <NavButton label={m.capture.openSettings} kind="secondary" onPress={() => void Linking.openSettings()} />}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {stage === 'live' && dictation.error !== 'denied' && (
        <View style={styles.footer}>
          <PressScale accessibilityRole="button" accessibilityLabel={listening ? t.stopA11y : t.startA11y} onPress={press} style={styles.stop}>
            {listening ? <View style={styles.stopSquare} /> : <Icon name="mic" size={28} color={color.onPrimary} />}
          </PressScale>
          <Text style={[type.label, { fontFamily: font.body, color: color.textSecondary }]}>{listening ? t.stop : errorText ? t.tryAgain : t.start}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

// Bar heights of V3-Dictar's two waves: yours in teal on the left, your partner's in coral on the right.
const LEFT = [14, 32, 22, 46, 26];
const RIGHT = [20, 42, 26, 36, 14];

/** Miti between two little waves that move while listening (still with Reduce Motion, and when not listening). */
function Waves({ listening }: { listening: boolean }) {
  const { color } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const [pulse] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduce || !listening) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 450, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [listening, reduce, pulse]);
  const bar = (h: number, i: number, tone: string) => {
    // Neighbouring bars move in opposite directions, so the wave ripples instead of breathing as one.
    const scaleY = pulse.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? [1, 0.55] : [0.6, 1] });
    return <Animated.View key={i} style={[styles.bar, { height: h, backgroundColor: tone, transform: [{ scaleY: listening && !reduce ? scaleY : 1 }] }]} />;
  };
  return (
    <View style={styles.waves} aria-hidden>
      <View style={styles.wave}>{LEFT.map((h, i) => bar(h, i, color.me))}</View>
      <Miti size={84} face={listening ? 'feliz' : 'contento'} />
      <View style={styles.wave}>{RIGHT.map((h, i) => bar(h, i, color.partner))}</View>
    </View>
  );
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.background },
  top: { paddingHorizontal: space[5], paddingTop: space[1] },
  content: { flexGrow: 1, gap: space[4], paddingHorizontal: space[5], paddingTop: 36, paddingBottom: space[4] },
  notice: { flex: 1, justifyContent: 'center', alignSelf: 'stretch', gap: space[4] },
  waves: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 60 },
  bar: { width: 5, borderRadius: 3 },
  status: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: space[2], height: 32, paddingHorizontal: space[3], borderRadius: radius.pill, backgroundColor: color.surface, marginTop: -space[1] },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  transcript: { fontFamily: font.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.8, color: color.ink, marginTop: space[1] },
  card: { borderRadius: 22, paddingHorizontal: space[4], paddingVertical: space[1], backgroundColor: color.surface },
  cardRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3] },
  cardLine: { borderBottomWidth: 1, borderBottomColor: color.line },
  cardValue: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  note: { color: color.textSecondary, fontFamily: font.body, lineHeight: 18 },
  footer: { alignItems: 'center', gap: space[2], paddingBottom: space[4], paddingTop: space[2] },
  stop: { width: 72, height: 72, borderRadius: 36, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' },
  stopSquare: { width: 22, height: 22, borderRadius: 4, backgroundColor: color.onPrimary },
}));
