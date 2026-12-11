// Sign-in through Clerk: email + password, or Google / Apple in the system browser. Sign-out ends the Clerk session.
// Success only activates the session; useSessionSync then loads the couple and the guards route.
import { getClerkInstance, useSignIn, useSignUp, useSSO } from '@clerk/expo';
import * as WebBrowser from 'expo-web-browser';
import { useCallback } from 'react';
import { Platform } from 'react-native';
import {
  AuthFlowError,
  finishPasswordReset,
  normalizeEmail,
  signInWithPassword,
  signUpWithPassword,
  startPasswordReset,
  verifyDevice,
  verifySignUp,
  type SignUpInput,
} from '@/lib/authFlow';
import { DEV_BYPASS_AUTH } from '@/lib/session';
import { rememberSignIn } from './lastSignIn';

export { authErrorMessage } from '@/lib/authFlow';

// On web the OAuth popup lands back on this app; this closes it and hands the URL to the opener.
WebBrowser.maybeCompleteAuthSession();

export type Provider = 'apple' | 'google';

/** Welcome offers the same way back after Clerk's 7-day sign-out (src/lib/lastSignIn.ts). */
const rememberPassword = (email: string) => rememberSignIn({ method: 'password', email: normalizeEmail(email) });

/** Iniciar sesión: password, then a code by email if Clerk does not know this device yet. */
export function usePasswordSignIn() {
  const { signIn } = useSignIn();
  const start = useCallback(async (email: string, password: string) => {
    const step = await signInWithPassword(signIn, email, password);
    if (step !== 'verify-device') rememberPassword(email);
    return step;
  }, [signIn]);
  const confirmDevice = useCallback(async (code: string, email: string) => {
    await verifyDevice(signIn, code);
    rememberPassword(email);
  }, [signIn]);
  const resendDeviceCode = useCallback(async () => {
    const { error } = await signIn.mfa.sendEmailCode();
    if (error) throw error;
  }, [signIn]);
  return { start, confirmDevice, resendDeviceCode };
}

/** Crea tu cuenta: create it, then confirm the email with the code Clerk sends. */
export function usePasswordSignUp() {
  const { signUp } = useSignUp();
  const start = useCallback((input: SignUpInput) => signUpWithPassword(signUp, input), [signUp]);
  const resendCode = useCallback(async () => {
    const { error } = await signUp.verifications.sendEmailCode();
    if (error) throw error;
  }, [signUp]);
  const verify = useCallback(async (code: string, email: string) => {
    await verifySignUp(signUp, code);
    rememberPassword(email);
  }, [signUp]);
  return { start, resendCode, verify };
}

/** ¿Olvidaste tu contraseña?: a code by email, then a new password, then signed in. */
export function usePasswordReset() {
  const { signIn } = useSignIn();
  const start = useCallback((email: string) => startPasswordReset(signIn, email), [signIn]);
  const finish = useCallback(async (code: string, password: string, email: string) => {
    await finishPasswordReset(signIn, code, password);
    rememberPassword(email);
  }, [signIn]);
  return { start, finish };
}

/** Google or Apple in the system browser (a popup on web). Resolves false when the person closed it. */
function useClerkOAuth() {
  const { startSSOFlow } = useSSO();

  return useCallback(
    async (provider: Provider): Promise<boolean> => {
      // Android keeps the browser tab around unless it was warmed up first.
      if (Platform.OS === 'android') await WebBrowser.warmUpAsync();
      try {
        const { createdSessionId, setActive, signUp } = await startSSOFlow({ strategy: `oauth_${provider}` });
        if (createdSessionId && setActive) {
          await setActive({ session: createdSessionId });
          rememberSignIn({ method: provider });
          return true;
        }
        // Back from the browser without a session: either cancelled, or Clerk wants more sign-up fields.
        if (signUp?.status === 'missing_requirements') throw new AuthFlowError('missing_requirements', signUp.missingFields);
        return false;
      } finally {
        if (Platform.OS === 'android') await WebBrowser.coolDownAsync();
      }
    },
    [startSSOFlow],
  );
}

/** Sample-data mode (EXPO_PUBLIC_DEV_BYPASS_AUTH=1) has no ClerkProvider, so useSSO would throw on Welcome. The flag is
 * fixed at build time, so the same hook runs on every render. */
const useNoOAuth = () => async (_provider: Provider): Promise<boolean> => false;
export const useOAuth = DEV_BYPASS_AUTH ? useNoOAuth : useClerkOAuth;

/** Ends the Clerk session on this device. The guards then show Welcome and the root layout clears cached data. */
export async function signOut(): Promise<void> {
  await getClerkInstance().signOut();
}
