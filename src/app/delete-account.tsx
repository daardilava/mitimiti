import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { confirmDeletionCode, deleteMyAccount, NoEmailFactorError, sendDeletionCode } from '@/api/account';
import { useCouple } from '@/api/expenses';
import { usePlan } from '@/api/plan';
import { manageSubscriptions } from '@/api/purchases';
import { deletionErrorMessage } from '@/lib/deleteAccount';
import { canUseFeature, deletionNotice } from '@/lib/plans';
import { DEV_BYPASS_AUTH, useSessionStore } from '@/lib/session';
import { CodeStep } from '@/ui/Auth';
import { Crown } from '@/ui/Crown';
import { Callout, Checkbox } from '@/ui/Form';
import { Icon } from '@/ui/Icon';
import { openPaywall } from '@/ui/Premium';
import { NavButton, Screen } from '@/ui/Screen';
import { font, radius, space, touch } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

// Borrar cuenta · from Ajustes › Cuenta, and from Setup for an account with no couple yet, so it sits outside both
// route guards. Says exactly what goes (the couple's space, for the partner too), asks to tick a box, and confirms
// with a code by email when the sign-in is older than Clerk allows. The order of the steps: src/lib/deleteAccount.ts.
export default function DeleteAccount() {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const signedIn = useSessionStore((s) => s.userId !== null) || DEV_BYPASS_AUTH;
  const hasCouple = useSessionStore((s) => s.householdId !== null);
  const email = useSessionStore((s) => s.email);
  const couple = useCouple();
  const plan = usePlan();
  const [understood, setUnderstood] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The masked email the code went to, once one was sent. */
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);

  if (!signedIn) return <Redirect href="/welcome" />;

  const partner = hasCouple && couple.data?.partnerJoined ? couple.data.partner.name : null;
  const done = () => router.replace('/welcome');
  const failure = (e: unknown) => (e instanceof NoEmailFactorError ? m.deleteAccount.errors.noEmail : deletionErrorMessage(e, m));

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      if ((await deleteMyAccount()) === 'deleted') return done();
      setCodeSentTo(await sendDeletionCode());
    } catch (e) {
      setError(failure(e));
    } finally {
      setBusy(false);
    }
  };

  if (codeSentTo) {
    return (
      <CodeStep
        title={m.deleteAccount.codeTitle}
        lead={m.deleteAccount.codeLead(codeSentTo)}
        submitLabel={m.deleteAccount.delete}
        submitKind="danger"
        errorMessage={failure}
        onVerify={async (code) => {
          await confirmDeletionCode(code);
          if ((await deleteMyAccount()) === 'deleted') done();
        }}
        onResend={async () => {
          await sendDeletionCode();
        }}
      />
    );
  }

  const items = [
    email ? m.deleteAccount.yourAccount(email) : m.deleteAccount.yourAccountNoEmail,
    partner ? m.deleteAccount.sharedSpace(partner) : m.deleteAccount.soloSpace,
    ...(partner ? [m.deleteAccount.partnerToo(partner)] : []),
  ];

  return (
    <Screen
      title={m.deleteAccount.title}
      lead={m.deleteAccount.lead}
      back="back"
      footer={
        <View style={{ gap: space[1] }}>
          <NavButton label={m.deleteAccount.delete} kind="danger" onPress={start} disabled={!understood} loading={busy} />
          <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.cancel}>
            <Text style={[type.row, { fontFamily: font.bodySemi, fontSize: 15, textDecorationLine: 'underline' }]}>{m.deleteAccount.notNow}</Text>
          </Pressable>
        </View>
      }
    >
      <View style={styles.card}>
        {items.map((item) => (
          <View key={item} style={styles.item}>
            <View style={styles.itemIcon}>
              <Icon name="trash" size={16} color={color.negative} />
            </View>
            <Text style={[type.body, { flex: 1, fontSize: 15, lineHeight: 21 }]}>{item}</Text>
          </View>
        ))}
      </View>
      <Text style={[type.body, { color: color.textSecondary, fontSize: 14, lineHeight: 20, marginHorizontal: 2 }]}>
        {m.deleteAccount.keepNote}
        {hasCouple && (
          <>
            {' '}
            <Text
              accessibilityRole="link"
              onPress={() => (canUseFeature(plan.gate, 'export') ? router.push('/export') : openPaywall('export'))}
              style={{ fontFamily: font.bodyBold, color: color.ink, textDecorationLine: 'underline' }}
            >
              {m.deleteAccount.exportLink}
            </Text>
          </>
        )}
      </Text>

      {/* The store subscription isn't part of the account: Apple asks apps to say billing continues through the store
          and to ask to cancel first; Google, that a step needed before deleting is clearly explained. */}
      {hasCouple && deletionNotice(plan.info) === 'payer' && (
        // V3-BorrarCuenta: on the gold tint, with the crown, and the way to the store right inside it.
        <View style={styles.gold} accessibilityRole="text">
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <Crown size={22} />
            <Text style={[type.body, { flex: 1, fontSize: 14, lineHeight: 20, color: color.goldText }]}>{m.deleteAccount.subscriptionPayer}</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => void manageSubscriptions()} style={styles.goldButton}>
            <Text style={[type.row, { fontFamily: font.bodyBold, fontSize: 14 }]}>{m.deleteAccount.manageFirst}</Text>
          </Pressable>
        </View>
      )}
      {hasCouple && partner && deletionNotice(plan.info) === 'partner' && (
        <Callout icon="bell" tone="neutral">
          {m.deleteAccount.subscriptionPartner(partner)}
        </Callout>
      )}

      <View style={styles.confirm}>
        <Checkbox
          checked={understood}
          onToggle={() => setUnderstood((v) => !v)}
          label={partner ? m.deleteAccount.confirm(partner) : m.deleteAccount.confirmSolo}
        >
          {partner ? m.deleteAccount.confirm(partner) : m.deleteAccount.confirmSolo}
        </Checkbox>
      </View>

      {error && (
        <Text style={[type.label, { color: color.negative }]} accessibilityLiveRegion="polite" accessibilityRole="alert">
          {error}
        </Text>
      )}
    </Screen>
  );
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.card, paddingHorizontal: space[4], paddingVertical: space[1] },
  item: { flexDirection: 'row', gap: space[3], alignItems: 'flex-start', paddingVertical: 10 },
  // v3: each thing that goes sits on a small red-tint circle (negative on negativeTint, checked in tokens.test.ts).
  itemIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: color.negativeTint, alignItems: 'center', justifyContent: 'center' },
  // The confirmation on its own white card, as in V3-BorrarCuenta.
  confirm: { backgroundColor: color.surface, borderRadius: 18, paddingHorizontal: space[4], paddingVertical: space[2] },
  gold: { backgroundColor: color.goldTint, borderRadius: 18, paddingVertical: 14, paddingHorizontal: space[4], gap: 10 },
  goldButton: { minHeight: touch, borderRadius: touch / 2, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  cancel: { minHeight: touch, alignItems: 'center', justifyContent: 'center' },
}));
