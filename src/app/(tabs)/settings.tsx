import { useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { signOut as endSession } from '@/api/auth';
import { useSettlements } from '@/api/balance';
import { coupleKey, useCouple, useExpenses, type Couple } from '@/api/expenses';
import { householdKey, useHousehold, useUpdateCoupleSettings, type CoupleSettingsInput } from '@/api/household';
import { planKey, usePlan, useRestorePurchases } from '@/api/plan';
import { manageSubscriptions } from '@/api/purchases';
import { AVATAR_IDS, type AvatarId } from '@/lib/avatars';
import { DEFAULT_PCT_MAX, DEFAULT_PCT_MIN, settingsErrorMessage, shareLabel } from '@/lib/coupleSettings';
import { CURRENCIES, CURRENCY_SYMBOL } from '@/lib/money';
import { canUseFeature, planLine } from '@/lib/plans';
import { setSamplePlan } from '@/lib/sample';
import { DEV_BYPASS_AUTH, useSessionStore } from '@/lib/session';
import { TextLink } from '@/ui/Auth';
import { Avatar } from '@/ui/Avatar';
import { Crown } from '@/ui/Crown';
import { Chip } from '@/ui/Form';
import { Icon } from '@/ui/Icon';
import { openPaywall } from '@/ui/Premium';
import { ProgressBar } from '@/ui/ProgressBar';
import { NavButton, Pending, Screen } from '@/ui/Screen';
import { BottomSheet } from '@/ui/Sheet';
import { Switch } from '@/ui/Switch';
import { font, radius, space, touch } from '@/ui/tokens';
import { makeStyles, useTheme, type AppearancePreference } from '@/ui/theme';
import { LANGUAGES, messages, useI18n, type LanguagePreference } from '@/i18n';

type Section = 'profile' | 'split' | 'currency';

/** Presets of the default split (V3-Ajustes): your share; anything else is Otra, set with − and +. */
const SPLIT_PRESETS = [60, 70] as const;
const STEP = 5;

// 13 · Ajustes (v3: V3-Ajustes): you and your avatar (Tu perfil from Editar), the plan, then Pareja (default split,
// couple code), Gastos (Exportar, currency), App (appearance, language), what is coming (reminders) and the account.
export default function Settings() {
  const { m } = useI18n();
  const client = useQueryClient();
  const couple = useCouple();
  const household = useHousehold();

  if (!couple.data || !household.data) {
    return (
      <Screen title={m.settings.title}>
        <Pending failed={couple.isError || household.isError} onRetry={() => [coupleKey, householdKey].forEach((queryKey) => client.invalidateQueries({ queryKey }))} />
      </Screen>
    );
  }
  return <SettingsForm couple={couple.data} joinCode={household.data.joinCode} joinCodeExpiresAt={household.data.joinCodeExpiresAt} />;
}

function SettingsForm({ couple, joinCode, joinCodeExpiresAt }: { couple: Couple; joinCode: string | null; joinCodeExpiresAt: string | null }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const update = useUpdateCoupleSettings();
  const expenses = useExpenses();
  const settlements = useSettlements();
  const email = useSessionStore((s) => s.email);
  const [status, setStatus] = useState<{ section: Section; error?: string } | null>(null);

  const save = (section: Section, input: CoupleSettingsInput) =>
    update.mutate(input, {
      onSuccess: () => setStatus({ section }),
      onError: (e) => setStatus({ section, error: settingsErrorMessage(e, m) }),
    });

  const hasMoney = (expenses.data?.length ?? 0) > 0 || (settlements.data?.length ?? 0) > 0;
  const expired = !joinCode || (joinCodeExpiresAt !== null && new Date(joinCodeExpiresAt) < new Date());
  const version = Constants.expoConfig?.version ?? '';

  return (
    <Screen title={m.settings.title}>
      <ProfileCard couple={couple} email={email} onSaveAvatar={(avatar) => save('profile', { avatar })} />
      <Status status={status} section="profile" />

      <PlanCard partnerName={couple.partner.name} />
      {DEV_BYPASS_AUTH && <DevPlan />}

      <Group title={m.settings.sectionCouple}>
        <View style={styles.block}>
          <BlockTitle title={m.settings.defaultSplit} detail={m.settings.defaultSplitDetail} />
          {/* Keyed on the saved split, so a failed save falls back to it once the couple refetches. */}
          <DefaultSplitChoice key={`${couple.defaultSplit}${couple.myDefaultPct}`} couple={couple} onSave={(input) => save('split', input)} />
          <Status status={status} section="split" />
        </View>
        <CoupleCode partnerJoined={couple.partnerJoined} partnerName={couple.partner.name} code={expired ? null : joinCode} />
      </Group>

      <Group title={m.settings.sectionExpenses}>
        <ExportRow />
        <View style={[styles.block, styles.topLine]}>
          <View style={styles.between}>
            <Text style={styles.rowTitle}>{m.settings.currency}</Text>
            {hasMoney && (
              <View style={styles.inline}>
                <Icon name="lock" size={14} color={color.textStrong2} />
                <Text style={[styles.rowValue, { color: color.textStrong2, fontFamily: font.bodySemi }]}>
                  {couple.currency} {CURRENCY_SYMBOL[couple.currency]}
                </Text>
              </View>
            )}
          </View>
          {!hasMoney && (
            <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel={m.settings.currency}>
              {CURRENCIES.map((c) => (
                <Chip key={c} label={c} selected={couple.currency === c} onPress={() => save('currency', { currency: c })} />
              ))}
            </View>
          )}
          <Text style={styles.detail}>{hasMoney ? m.settings.currencyLocked : m.settings.currencyFree}</Text>
          <Status status={status} section="currency" />
        </View>
      </Group>

      <Group title={m.settings.sectionApp}>
        <AppearanceChoice />
        <LanguageChoice />
      </Group>

      <Group title={m.settings.reminders} badge={m.settings.soon}>
        <Coming title={m.settings.settleReminder} detail={m.settings.settleReminderDetail} />
        <Coming title={m.settings.newExpenseAlert} detail={m.settings.newExpenseAlertDetail(couple.partner.name)} last />
      </Group>

      <Account email={email} />

      <Text style={[type.label, { fontFamily: font.body, fontSize: 12, color: color.textTertiary, textAlign: 'center', marginTop: space[2] }]}>
        {m.settings.versionLine(version)}
      </Text>
    </Screen>
  );
}

/** You (Editar opens Tu perfil), your avatar as a strip that saves on tap, and the partner once they joined. */
function ProfileCard({ couple, email, onSaveAvatar }: { couple: Couple; email: string | null; onSaveAvatar: (avatar: AvatarId | null) => void }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const [picked, setPicked] = useState<AvatarId | null>(couple.me.avatar);
  const pick = (avatar: AvatarId | null) => {
    if (avatar === picked) return;
    setPicked(avatar);
    onSaveAvatar(avatar);
  };
  const options: (AvatarId | null)[] = [...AVATAR_IDS, null];

  return (
    <View style={[styles.card, { paddingHorizontal: 14, paddingVertical: space[1] }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={m.settings.editProfileA11y} onPress={() => router.push('/profile')} style={({ pressed }) => [styles.profileRow, styles.lined, pressed && { opacity: 0.7 }]}>
        <View style={styles.meRing}>
          <Avatar name={couple.me.name} isMe avatar={picked} size={40} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 15 }]} numberOfLines={1}>
            {couple.me.name} <Text style={{ fontFamily: font.bodyMedium, color: color.textTertiary }}>{m.settings.youMark}</Text>
          </Text>
          {email && (
            <Text style={[styles.detail, { marginTop: 0 }]} numberOfLines={1}>
              {email}
            </Text>
          )}
        </View>
        <Text style={[type.row, { fontFamily: font.bodySemi, fontSize: 14 }]}>{m.settings.edit}</Text>
      </Pressable>

      <View style={[styles.lined, { paddingTop: space[1], paddingBottom: space[3] }]}>
        <Text style={[styles.detail, { marginTop: 0 }]}>{m.settings.avatarStrip(couple.partner.name)}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={styles.stripContent} accessibilityRole="radiogroup" accessibilityLabel={m.settings.avatar}>
          {options.map((id) => {
            const on = picked === id;
            const label = id ? m.avatars[id] : m.settings.avatarInitial;
            return (
              <Pressable
                key={id ?? 'initial'}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={m.settings.avatarA11y(label)}
                onPress={() => pick(id)}
                style={[styles.stripOption, on && styles.stripOptionOn]}
              >
                <Avatar name={couple.me.name} isMe avatar={id} size={40} />
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.profileRow}>
        <Avatar name={couple.partner.name} isMe={false} avatar={couple.partner.avatar} size={40} />
        <Text style={[type.row, { flex: 1, fontFamily: font.bodyBold, fontSize: 15 }]} numberOfLines={1}>
          {couple.partner.name}
        </Text>
        <Text style={[styles.detail, { marginTop: 0 }]}>{couple.partnerJoined ? m.settings.partner : m.settings.notJoinedYet}</Text>
      </View>
    </View>
  );
}

/**
 * 50 / 50, 60 / 40, 70 / 30 (read as "Tú / Ana") or Otra: your share with − and +, in steps of 5. Each person sets
 * their own share; the partner sees the complement. A tap saves at once; the stepper saves once you stop.
 */
function DefaultSplitChoice({ couple, onSave }: { couple: Couple; onSave: (input: CoupleSettingsInput) => void }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const isPct = couple.defaultSplit === 'pct';
  const saved = isPct ? couple.myDefaultPct : 50;
  const isPreset = !isPct || (SPLIT_PRESETS as readonly number[]).includes(saved);
  const [other, setOther] = useState(!isPreset);
  const [mine, setMine] = useState(saved);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const choose = (pct: number | 'half') => {
    setOther(false);
    if (timer.current) clearTimeout(timer.current);
    setMine(pct === 'half' ? 50 : pct);
    onSave(pct === 'half' ? { defaultSplit: 'half' } : { defaultSplit: 'pct', myPct: pct });
  };
  const step = (delta: number) => {
    const next = Math.min(DEFAULT_PCT_MAX, Math.max(DEFAULT_PCT_MIN, mine + delta));
    setMine(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onSave({ defaultSplit: 'pct', myPct: next }), 700);
  };

  const options: { id: 'half' | 'other' | (typeof SPLIT_PRESETS)[number]; label: string; a11y: string; on: boolean }[] = [
    { id: 'half', label: '50 / 50', a11y: m.settings.half, on: !other && !isPct },
    ...SPLIT_PRESETS.map((p) => ({ id: p, label: `${p} / ${100 - p}`, a11y: shareLabel(p, couple.partner.name, m), on: !other && isPct && saved === p })),
    { id: 'other', label: m.settings.other, a11y: m.settings.other, on: other },
  ];

  return (
    <View style={{ gap: space[2], marginTop: space[1] }}>
      <View style={styles.grid4} accessibilityRole="radiogroup" accessibilityLabel={m.settings.defaultSplit}>
        {options.map((o) => (
          <Pressable key={o.id} accessibilityRole="radio" accessibilityState={{ checked: o.on }} accessibilityLabel={o.a11y} onPress={() => (o.id === 'other' ? setOther(true) : choose(o.id))} style={[styles.option, o.on && styles.optionOn]}>
            <Text style={[styles.optionText, o.on && { color: color.onPrimary }]} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        ))}
      </View>
      {other && (
        <View style={styles.between}>
          <Text style={[type.row, { fontFamily: font.bodySemi, fontSize: 14 }]}>{m.settings.yourShareShort}</Text>
          <View style={styles.inline}>
            <Pressable accessibilityRole="button" accessibilityLabel={m.ui.less(m.settings.you2)} onPress={() => step(-STEP)} disabled={mine <= DEFAULT_PCT_MIN} style={styles.stepButton}>
              <Icon name="minus" size={18} color={color.ink} />
            </Pressable>
            <Text style={styles.stepValue} accessibilityLiveRegion="polite">
              {mine} %
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel={m.ui.more(m.settings.you2)} onPress={() => step(STEP)} disabled={mine >= DEFAULT_PCT_MAX} style={styles.stepButton}>
              <Text style={[type.row, { fontSize: 22, lineHeight: 24 }]}>+</Text>
            </Pressable>
          </View>
        </View>
      )}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ marginTop: space[1] }}>
        <ProgressBar segments={[{ value: mine / 100, color: color.me }, { value: 1 - mine / 100, color: color.partner }]} />
      </View>
      <Text style={[type.label, { fontFamily: font.bodySemi, fontSize: 13, color: color.meText }]} accessibilityLiveRegion="polite">
        {mine === 50 && !other && !isPct ? m.settings.newStartsHalf : m.settings.newStartsWith(shareLabel(mine, couple.partner.name, m))}
      </Text>
    </View>
  );
}

/** Código de pareja, in Pareja: the code to share until the partner joins, then just that it isn't needed. */
function CoupleCode({ partnerJoined, partnerName, code }: { partnerJoined: boolean; partnerName: string; code: string | null }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  if (partnerJoined) {
    return (
      <View style={[styles.row, styles.topLine]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.rowTitle}>{m.settings.coupleCode}</Text>
          <Text style={[styles.detail, { marginTop: 0 }]}>{m.settings.partnerJoinedNoCode(partnerName)}</Text>
        </View>
      </View>
    );
  }
  return (
    <View style={[styles.block, styles.topLine, { flexDirection: 'row', alignItems: 'center', gap: space[3] }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.rowTitle}>{m.settings.coupleCode}</Text>
        {code ? (
          <Text style={styles.code} accessibilityLabel={m.settings.codeA11y(code.split('').join(' '))}>
            {code}
          </Text>
        ) : (
          <Text style={type.body}>{m.settings.codeExpired}</Text>
        )}
        <TextLink label={code ? m.settings.share : m.settings.newCode} onPress={() => router.push('/invite')} />
      </View>
      {code && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copied ? m.settings.copied : m.settings.copyCode}
          onPress={async () => {
            await Clipboard.setStringAsync(code);
            setCopied(true);
          }}
          style={styles.stepButton}
        >
          <Icon name={copied ? 'check' : 'copy'} size={20} color={color.ink} />
        </Pressable>
      )}
    </View>
  );
}

/** Exportar movimientos: Premium, so on Free it carries the crown and opens the paywall. */
function ExportRow() {
  const { m } = useI18n();
  const { gate } = usePlan();
  const open = canUseFeature(gate, 'export');
  return (
    <LinkRow
      label={m.settings.exportRow}
      a11y={open ? m.settings.exportRow : `${m.settings.exportRow}, ${m.premium.badge}`}
      crown={!open}
      value={m.settings.exportFormats}
      onPress={() => (open ? router.push('/export') : openPaywall('export'))}
    />
  );
}

/** Automático follows the phone; Claro / Oscuro stay on this phone only (not shared with the partner). */
function AppearanceChoice() {
  const { m } = useI18n();
  const { color, preference, setPreference } = useTheme();
  const styles = useStyles();
  const options: { id: AppearancePreference; label: string }[] = [
    { id: 'system', label: m.settings.automatic },
    { id: 'light', label: m.settings.light },
    { id: 'dark', label: m.settings.dark },
  ];
  return (
    <View style={styles.block}>
      <BlockTitle title={m.settings.appearance} detail={m.settings.appearanceDetail} />
      <View style={[styles.grid4, { marginTop: space[1] }]} accessibilityRole="radiogroup" accessibilityLabel={m.settings.appearance}>
        {options.map((o) => {
          const on = preference === o.id;
          return (
            <Pressable key={o.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setPreference(o.id)} style={[styles.option, on && styles.optionOn]}>
              <Text style={[styles.optionText, on && { color: color.onPrimary }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Automático follows the phone's language; the others stay on this phone. Each language is named in itself. */
function LanguageChoice() {
  const { m, preference, setPreference } = useI18n();
  const { color } = useTheme();
  const styles = useStyles();
  const options: { id: LanguagePreference; label: string }[] = [
    { id: 'system', label: m.settings.automatic },
    ...LANGUAGES.map((l) => ({ id: l, label: messages[l].language.name })),
  ];
  return (
    <View style={[styles.block, styles.topLine]}>
      <BlockTitle title={m.settings.language} detail={m.settings.languageDetail} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={{ gap: 6, paddingHorizontal: space[4] }} accessibilityRole="radiogroup" accessibilityLabel={m.settings.language}>
        {options.map((o) => {
          const on = preference === o.id;
          return (
            <Pressable key={o.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setPreference(o.id)} style={[styles.option, styles.optionAuto, on && styles.optionOn]}>
              <Text style={[styles.optionText, on && { color: color.onPrimary }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Cuenta: who is signed in, Cerrar sesión (asks once more in a sheet), Información legal and Borrar cuenta. */
function Account({ email }: { email: string | null }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const setHousehold = useSessionStore((s) => s.setHousehold);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const signOut = async () => {
    setBusy(true);
    if (DEV_BYPASS_AUTH) setHousehold(null);
    else await endSession();
    setConfirming(false);
    router.replace('/welcome');
  };

  return (
    <Group title={m.settings.account}>
      {email && (
        <View style={[styles.block, { paddingBottom: space[1] }]}>
          <Text style={[styles.detail, { marginTop: 0 }]}>
            {m.settings.signedInAsLead} <Text style={{ fontFamily: font.bodyBold, color: color.ink }}>{email}</Text>
          </Text>
        </View>
      )}
      <LinkRow label={m.settings.signOut} onPress={() => setConfirming(true)} first={!email} />
      <LinkRow label={m.settings.legal} onPress={() => router.push('/legal')} />
      <LinkRow label={m.settings.deleteAccount} onPress={() => router.push('/delete-account')} />

      <BottomSheet visible={confirming} label={m.settings.signOutTitle} closeButton={false} onClose={() => !busy && setConfirming(false)}>
        <View style={{ gap: 4, marginBottom: space[2] }}>
          <Text style={[type.heading, { fontSize: 19 }]} accessibilityRole="header">
            {m.settings.signOutTitle}
          </Text>
          <Text style={[type.body, { fontSize: 14, lineHeight: 20, color: color.textSecondary }]}>{m.settings.signOutConfirm}</Text>
        </View>
        <NavButton label={m.settings.signOut} onPress={signOut} loading={busy} />
        <NavButton label={m.settings.cancel} kind="secondary" onPress={() => setConfirming(false)} disabled={busy} />
      </BottomSheet>
    </Group>
  );
}

/**
 * Tu plan: Free with what Premium adds and the way there, or Premium on the dark card with who pays and until when.
 * Only the payer manages the store subscription (the store only lets them); the partner is told who does.
 */
function PlanCard({ partnerName }: { partnerName: string }) {
  const { m, d } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const plan = usePlan();
  const restore = useRestorePurchases();
  const [note, setNote] = useState<string | null>(null);
  if (!plan.data) return null;

  const { info } = plan;
  const line = planLine(info);
  // Renewals are often a year away: always with the year, "23 oct 2027" (the PDF's format).
  const day = (iso: string) => m.exportData.pdf.dateWithYear(d.shortDate(iso), Number(iso.slice(0, 4)));
  const manage = async () => {
    setNote(null);
    if (!(await manageSubscriptions())) setNote(m.settings.noStorePage);
  };
  const restorePurchases = () => {
    setNote(null);
    restore.mutate(undefined, {
      onSuccess: (now) => setNote(now.plan === 'premium' ? null : m.paywall.restoreNone),
      onError: () => setNote(m.paywall.restoreFailed),
    });
  };

  if (line.kind === 'free') {
    const benefits = [m.paywall.benefits.scan.title, m.paywall.benefits.dictate.title, m.paywall.benefits.export.title];
    return (
      <View style={[styles.card, styles.planFree]}>
        <View style={styles.between}>
          <Text style={[styles.rowTitle, { fontSize: 13, color: color.textSecondary }]} accessibilityRole="header">
            {m.settings.planTitle}
          </Text>
          <View style={[styles.badge, { backgroundColor: color.surface2 }]}>
            <Text style={[type.effect, { fontFamily: font.bodyBold, color: color.ink }]}>{m.settings.planFree}</Text>
          </View>
        </View>
        <Text style={[type.heading, { fontSize: 18, marginTop: 4 }]}>{m.settings.planFreeDetail}</Text>
        <View style={{ gap: 6, marginTop: 10 }}>
          {benefits.map((b) => (
            <View key={b} style={styles.inline} accessible accessibilityLabel={`${b}, ${m.premium.badge}`}>
              <Crown size={18} />
              <Text style={[type.body, { fontSize: 14, color: color.textStrong2 }]}>{b}</Text>
            </View>
          ))}
        </View>
        <View style={{ marginTop: space[3] }}>
          <NavButton label={m.premium.see} onPress={() => openPaywall()} />
        </View>
        <Pressable accessibilityRole="button" onPress={restorePurchases} disabled={restore.isPending} style={[styles.underlineButton, restore.isPending && { opacity: 0.4 }]}>
          <Text style={styles.underline}>{m.paywall.restore}</Text>
        </Pressable>
        {note && (
          <Text style={[styles.detail, { textAlign: 'center' }]} accessibilityLiveRegion="polite">
            {note}
          </Text>
        )}
      </View>
    );
  }

  const date =
    line.kind === 'lifetime' ? m.settings.lifetime
    : line.kind === 'renews' ? m.settings.renews(day(line.date))
    : line.kind === 'ends' ? m.settings.ends(day(line.date))
    : m.settings.trialEnds(day(line.date));
  const muted = [type.body, { fontSize: 13, lineHeight: 18, color: color.onInk }];
  return (
    <View style={[styles.card, styles.planPremium]}>
      <View style={styles.between}>
        <Text style={[type.heading, { fontSize: 18, color: color.onHero, flex: 1 }]} accessibilityRole="header">
          {m.settings.planPremium}
        </Text>
        <View style={[styles.badge, { backgroundColor: color.heroRaised }]}>
          <Text style={[type.effect, { color: color.gold }]}>{info.status === 'billing_issue' ? m.settings.planIssue : m.settings.planActive}</Text>
        </View>
      </View>
      <Text style={[muted, { marginTop: 4 }]}>{info.isPayer ? m.settings.payerYouBoth : m.settings.payerPartnerBoth(partnerName)}</Text>
      {info.status === 'billing_issue' && line.kind === 'ends' ? <Text style={muted}>{m.settings.billingIssue(day(line.date))}</Text> : <Text style={muted}>{date}</Text>}
      {info.isPayer ? (
        <Pressable accessibilityRole="button" onPress={manage} style={styles.heroPill}>
          <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 13, color: color.hero }]}>{info.status === 'billing_issue' ? m.settings.fixPayment : m.settings.manage}</Text>
        </Pressable>
      ) : (
        <Text style={muted}>{m.settings.managedBy(partnerName)}</Text>
      )}
      <Pressable accessibilityRole="button" onPress={restorePurchases} disabled={restore.isPending} style={[styles.underlineButton, { alignSelf: 'flex-start' }, restore.isPending && { opacity: 0.4 }]}>
        <Text style={[styles.underline, { color: color.onInk }]}>{m.paywall.restore}</Text>
      </Pressable>
      {note && (
        <Text style={muted} accessibilityLiveRegion="polite">
          {note}
        </Text>
      )}
    </View>
  );
}

/** Sample data only: switch the couple between Free and Premium to check every gated screen. */
function DevPlan() {
  const { m } = useI18n();
  const client = useQueryClient();
  const { color, type } = useTheme();
  const styles = useStyles();
  const { info } = usePlan();
  const pick = (plan: 'free' | 'premium') => {
    setSamplePlan(plan);
    client.invalidateQueries({ queryKey: planKey });
  };
  return (
    <View style={{ gap: 6 }}>
      <Text style={[type.label, { fontFamily: font.body, fontSize: 12, color: color.textSecondary, paddingHorizontal: space[1] }]}>{m.premium.devPlan}</Text>
      <View style={styles.inline} accessibilityRole="radiogroup" accessibilityLabel={m.premium.devPlan}>
        <Chip label={m.premium.devFree} selected={info.plan === 'free'} onPress={() => pick('free')} />
        <Chip label={m.premium.devPremium} selected={info.plan === 'premium'} onPress={() => pick('premium')} />
      </View>
    </View>
  );
}

/** v3: a small section title on the background (with an optional badge), then a borderless card of rows. */
function Group({ title, badge, children }: { title: string; badge?: string; children?: ReactNode }) {
  const { color, type } = useTheme();
  const styles = useStyles();
  return (
    <View style={{ gap: 6, marginTop: space[1] }}>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {title}
        </Text>
        {badge && (
          <View style={[styles.badge, { backgroundColor: color.surface3, height: 22 }]}>
            <Text style={[type.effect, { fontFamily: font.bodyBold, fontSize: 11, color: color.textStrong2 }]}>{badge}</Text>
          </View>
        )}
      </View>
      <View style={[styles.card, { overflow: 'hidden' }]}>{children}</View>
    </View>
  );
}

function BlockTitle({ title, detail }: { title: string; detail?: string }) {
  const styles = useStyles();
  return (
    <View>
      <Text style={styles.rowTitle}>{title}</Text>
      {detail && <Text style={styles.detail}>{detail}</Text>}
    </View>
  );
}

/** A tappable row with a chevron (Exportar, Cerrar sesión…); a line above every row but the first of its card. */
function LinkRow({ label, a11y, value, crown, onPress, first }: { label: string; a11y?: string; value?: string; crown?: boolean; onPress: () => void; first?: boolean }) {
  const { color } = useTheme();
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y ?? label} onPress={onPress} style={({ pressed }) => [styles.row, !first && styles.topLine, pressed && { opacity: 0.6 }]}>
      <View style={[styles.inline, { flex: 1 }]}>
        <Text style={styles.rowTitle}>{label}</Text>
        {crown && <Crown size={18} />}
      </View>
      {value && <Text style={styles.rowValue}>{value}</Text>}
      <Icon name="forward" size={18} color={color.iconOff} />
    </Pressable>
  );
}

/** A reminder that is coming: its switch is there, off and disabled, and says "pronto" to screen readers. */
function Coming({ title, detail, last }: { title: string; detail: string; last?: boolean }) {
  const { m } = useI18n();
  const styles = useStyles();
  return (
    <View style={[styles.row, { opacity: 0.6, paddingVertical: space[2] }, !last && styles.bottomLine]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={[styles.detail, { marginTop: 0 }]}>{detail}</Text>
      </View>
      <Switch value={false} onValueChange={() => {}} label={m.settings.comingA11y(title)} disabled />
    </View>
  );
}

function Status({ status, section }: { status: { section: Section; error?: string } | null; section: Section }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  if (status?.section !== section) return null;
  return (
    <Text style={[type.label, { color: status.error ? color.negative : color.textSecondary }]} accessibilityLiveRegion="polite">
      {status.error ?? m.settings.saved}
    </Text>
  );
}

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.card },
  planFree: { padding: space[4] },
  planPremium: { padding: space[4], backgroundColor: color.hero, gap: 2 },
  heroPill: { alignSelf: 'flex-start', minHeight: touch, paddingHorizontal: space[4], borderRadius: touch / 2, backgroundColor: color.onHero, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  badge: { height: 24, paddingHorizontal: 10, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  underlineButton: { minHeight: touch, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  underline: { fontFamily: font.bodySemi, fontSize: 13, color: color.textStrong2, textDecorationLine: 'underline' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[1] },
  sectionTitle: { fontFamily: font.bodySemi, fontSize: 13, color: color.textSecondary },
  block: { paddingVertical: space[3], paddingHorizontal: space[4], gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingLeft: space[4], paddingRight: 14 },
  topLine: { borderTopWidth: 1, borderTopColor: color.line },
  bottomLine: { borderBottomWidth: 1, borderBottomColor: color.line },
  lined: { borderBottomWidth: 1, borderBottomColor: color.line },
  rowTitle: { ...type.row, fontFamily: font.bodySemi, fontSize: 15 },
  rowValue: { fontFamily: font.bodyMedium, fontSize: 14, color: color.textTertiary },
  detail: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: color.textTertiary, marginTop: 2 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[2] },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginTop: space[2] },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 60 },
  // Your avatar with the teal ring (you are teal).
  meRing: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: color.me, alignItems: 'center', justifyContent: 'center' },
  strip: { marginHorizontal: -14, marginTop: space[2] },
  stripContent: { gap: space[2], paddingHorizontal: 14, paddingVertical: 4 },
  stripOption: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  stripOptionOn: { borderColor: color.ink },
  grid4: { flexDirection: 'row', gap: 6 },
  option: { flex: 1, minHeight: touch, borderRadius: touch / 2, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space[2] },
  optionAuto: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', paddingHorizontal: 14 },
  optionOn: { backgroundColor: color.ink },
  optionText: { fontFamily: font.bodySemi, fontSize: 13, color: color.ink },
  stepButton: { width: touch, height: touch, borderRadius: touch / 2, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center' },
  stepValue: { minWidth: 52, textAlign: 'center', fontFamily: font.bodyBold, fontSize: 16, color: color.ink, fontVariant: ['tabular-nums'] },
  code: { fontFamily: font.display, fontSize: 24, letterSpacing: 6, color: color.ink },
}));
