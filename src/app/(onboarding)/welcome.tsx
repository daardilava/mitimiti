import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authErrorMessage, signOut, useOAuth } from '@/api/auth';
import { useLastSignIn } from '@/api/lastSignIn';
import { providerLabel } from '@/lib/lastSignIn';
import { DEV_BYPASS_AUTH, useSessionStore, type NextStep } from '@/lib/session';
import { Callout } from '@/ui/Form';
import { Miti, Wordmark } from '@/ui/Miti';
import { NavButton } from '@/ui/Screen';
import { font, space, touch } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

// 01 · Bienvenida. A phone that signed in before (Clerk signs out after 7 days) gets the same way back as the main
// button: "Continuar con Google / Apple" runs it right here, "Iniciar sesión" opens the form with the email filled in.
export default function Welcome() {
  const { m } = useI18n();
  const { type } = useTheme();
  const styles = useStyles();
  const clerkSignedIn = useSessionStore((s) => s.userId !== null);
  const signedIn = clerkSignedIn || DEV_BYPASS_AUTH;
  // Both paths need a signed-in person: new people create an account first, then continue to the chosen one.
  const to = (next: NextStep): Href => (signedIn ? `/${next}` : { pathname: '/sign-up', params: { next } });
  // Why someone is back here: their account was deleted, or their partner's deletion took the couple with it. The
  // session store clears it once something new happens (a sign-in, a new couple), not when this screen unmounts:
  // navigation and React's development double-mount remount it, which erased the notice before anyone saw it.
  const notice = useSessionStore((s) => s.notice);
  // An account without a couple lands here too: its link signs it out first, so another account can log in.
  const [leaving, setLeaving] = useState(false);
  const logIn = async () => {
    if (clerkSignedIn) {
      setLeaving(true);
      try {
        await signOut();
      } finally {
        setLeaving(false);
      }
    }
    router.push('/sign-in');
  };

  const last = useLastSignIn();
  const returning = !clerkSignedIn && !DEV_BYPASS_AUTH && !notice ? last : null;
  const provider = returning ? providerLabel(returning.method) : null;
  const signInWith = useOAuth();
  const [oauthBusy, setOauthBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Signed in, the guards take a couple's member to Inicio; an account without one stays here, on the two choices.
  const continueWithProvider = async () => {
    if (!returning || returning.method === 'password') return;
    setOauthBusy(true);
    setError(null);
    try {
      await signInWith(returning.method);
    } catch (e) {
      setError(authErrorMessage(e, m));
    } finally {
      setOauthBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Tinta behind in both modes: light status bar text, whatever the phone's mode. */}
      <StatusBar style="light" />
      <View style={styles.hero}>
        <Miti size={176} />
        <Wordmark size={44} />
        <Text style={[type.body, styles.tagline]}>{m.welcome.tagline}</Text>
      </View>
      {notice && (
        <View accessibilityLiveRegion="polite">
          <Callout icon="check">{notice === 'accountDeleted' ? m.welcome.accountDeleted : m.welcome.coupleDeleted}</Callout>
        </View>
      )}
      <View style={{ gap: space[3] }}>
        {returning && (
          <>
            {(provider || returning.email) && (
              <Text style={[type.label, styles.last]}>{provider ? m.welcome.lastWith(provider) : m.welcome.lastAs(returning.email ?? '')}</Text>
            )}
            {provider ? (
              <NavButton label={m.authUi.continueWith(provider)} kind="brand" onPress={continueWithProvider} loading={oauthBusy} />
            ) : (
              <NavButton href={{ pathname: '/sign-in', params: returning.email ? { email: returning.email } : {} }} label={m.welcome.signIn} kind="brand" />
            )}
            {error && (
              <Text style={[type.label, styles.last]} accessibilityLiveRegion="polite">
                {error}
              </Text>
            )}
          </>
        )}
        <NavButton href={to('setup')} label={m.welcome.create} kind={returning ? 'outline' : 'brand'} disabled={oauthBusy} />
        <NavButton href={to('join')} label={m.welcome.haveCode} kind="outline" />
        {/* Sample-data mode has no Clerk to log in to. */}
        {!DEV_BYPASS_AUTH && (
          <Pressable accessibilityRole="link" hitSlop={12} style={styles.signIn} onPress={logIn} disabled={leaving || oauthBusy}>
            <Text style={[type.row, styles.signInText]}>{clerkSignedIn ? m.welcome.otherAccount : returning ? m.welcome.otherWay : m.welcome.signIn}</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.brandInk, padding: space[6], gap: space[6] },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[5] },
  tagline: { color: color.onBrandInk, fontSize: 18, lineHeight: 27, textAlign: 'center', maxWidth: 320 },
  last: { color: color.onBrandInk, textAlign: 'center' },
  signIn: { minHeight: touch, alignItems: 'center', justifyContent: 'center' },
  signInText: { color: color.wordmarkGreen, fontFamily: font.bodySemi, fontSize: 16, textDecorationLine: 'underline' },
}));
