import { ClerkProvider } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka';
import { HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold, useFonts } from '@expo-google-fonts/hanken-grotesk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { isRunningInExpoGo } from 'expo';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider as NavigationThemeProvider, type Theme as NavigationTheme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useMemo } from 'react';
import { usePlanSync } from '@/api/plan';
import { DEV_BYPASS_AUTH, useSessionStore, useSessionSync } from '@/lib/session';
import { I18nProvider } from '@/i18n';
import { ThemeProvider, useTheme } from '@/ui/theme';
import { ToastHost } from '@/ui/Toast';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 2 } },
});

const clerkPublishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';

// The splash (app.json › expo-splash-screen) stays up until the fonts and the session are ready, so no blank frame
// shows between it and the first screen; then it fades out. Module scope, as the Expo docs recommend.
SplashScreen.preventAutoHideAsync().catch(() => {});
// Expo Go can't customise the splash and warns on every launch; development and store builds fade it.
if (!isRunningInExpoGo()) SplashScreen.setOptions({ duration: 300, fade: true });

export default function RootLayout() {
  // Sample-data mode never talks to Clerk, so it runs without a key.
  if (DEV_BYPASS_AUTH) {
    return (
      <I18nProvider>
        <ThemeProvider>
          <App />
        </ThemeProvider>
      </I18nProvider>
    );
  }
  if (!clerkPublishableKey) throw new Error('Set EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in .env (Clerk Dashboard › API keys), or EXPO_PUBLIC_DEV_BYPASS_AUTH=1.');

  // Language outside theme: category names in the theme follow the language.
  return (
    <I18nProvider>
      <ThemeProvider>
        <ClerkProvider publishableKey={clerkPublishableKey} tokenCache={tokenCache}>
          <SessionSync />
          <App />
        </ClerkProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

function SessionSync() {
  useSessionSync();
  return null;
}

/** RevenueCat follows the session; its news refreshes the plan. Inside QueryClientProvider. */
function PlanSync() {
  usePlanSync();
  return null;
}

function App() {
  const { color, scheme } = useTheme();
  // React Navigation draws stack and tab backgrounds itself; give it our palette so nothing flashes white in dark.
  const navigationTheme = useMemo<NavigationTheme>(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, primary: color.ink, background: color.background, card: color.surface, text: color.ink, border: color.line, notification: color.negative } };
  }, [scheme, color]);

  // The native root view shows behind the keyboard and during transitions (Android in particular).
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(color.background).catch(() => {});
  }, [color.background]);

  const [fontsLoaded] = useFonts({ HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold, Fredoka_600SemiBold });
  const loading = useSessionStore((s) => s.loading);
  const hasHousehold = useSessionStore((s) => s.householdId !== null);
  const pendingRoute = useSessionStore((s) => s.pendingRoute);

  // Creating or joining a couple flips the guards below; navigate only after that render committed.
  useEffect(() => {
    if (!hasHousehold || !pendingRoute) return;
    useSessionStore.setState({ pendingRoute: null });
    router.replace(pendingRoute);
  }, [hasHousehold, pendingRoute]);

  // Signing out: nothing cached from this couple may show to whoever signs in next.
  useEffect(() => {
    if (!hasHousehold) queryClient.clear();
  }, [hasHousehold]);

  const ready = fontsLoaded && !loading;
  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <PlanSync />
      <NavigationThemeProvider value={navigationTheme}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.background } }}>
          <Stack.Protected guard={hasHousehold}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="invite" />
            <Stack.Screen name="expense/new" options={{ presentation: 'modal' }} />
            {/* Escanear and Dictar (docs/PLAN.md › Scan + Dictate): full screen like a camera; the review is a modal. */}
            <Stack.Screen name="expense/scan" options={{ presentation: 'fullScreenModal' }} />
            <Stack.Screen name="expense/dictate" options={{ presentation: 'fullScreenModal' }} />
            <Stack.Screen name="expense/receipt" options={{ presentation: 'modal' }} />
            <Stack.Screen name="expense/[id]/index" />
            <Stack.Screen name="expense/[id]/edit" options={{ presentation: 'modal' }} />
            <Stack.Screen name="settle/index" />
            <Stack.Screen name="settle/done" options={{ gestureEnabled: false }} />
            <Stack.Screen name="profile" />
            <Stack.Screen name="budgets" />
            <Stack.Screen name="export" />
            <Stack.Screen name="legal" />
            <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
          </Stack.Protected>
          <Stack.Protected guard={!hasHousehold}>
            <Stack.Screen name="(onboarding)" />
          </Stack.Protected>
          <Stack.Screen name="sso-callback" />
          {/* Legal texts: opened from Crea tu cuenta (signed out) and from Ajustes (signed in). */}
          <Stack.Screen name="terms" />
          <Stack.Screen name="privacy" />
          {/* Borrar cuenta: from Ajustes, and from Setup for an account without a couple. */}
          <Stack.Screen name="delete-account" />
        </Stack>
        <ToastHost />
      </NavigationThemeProvider>
    </QueryClientProvider>
  );
}
