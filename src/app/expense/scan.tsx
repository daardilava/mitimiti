import { CameraView, useCameraPermissions } from 'expo-camera';
import { Redirect, router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCouple, type Couple } from '@/api/expenses';
import { usePlan } from '@/api/plan';
import { pickFromLibrary, readReceipt, shrinkPhoto, type ReceiptAnswer } from '@/api/receipts';
import { useScanConsent } from '@/api/scanConsent';
import { daysAgo } from '@/lib/dates';
import { setReceipt } from '@/lib/draftStore';
import { canUse } from '@/lib/premium';
import { readingFromAi } from '@/lib/receiptDraft';
import { AddHeader } from '@/ui/AddModes';
import { Icon } from '@/ui/Icon';
import { PressScale } from '@/ui/Press';
import { Loading, NavButton } from '@/ui/Screen';
import { font, radius, space, touch } from '@/ui/tokens';
import { makeStyles, useTheme } from '@/ui/theme';
import { useI18n } from '@/i18n';

// Escanear (V3-Escanear; docs/PLAN.md › Scan + Dictate), Premium: frame the receipt, take the photo (or pick one), and
// Revisar gasto opens with what was read. The photo is shrunk on the phone, sent once to read-receipt and never kept.
// The camera sits in a rounded frame under Escribir · Escanear · Dictar, on the app's own colours in both modes.
export default function Scan() {
  const { m } = useI18n();
  const couple = useCouple();
  const { gate } = usePlan();

  if (!couple.data) return <Loading title={m.capture.scan.title} error={couple.error} />;
  // Free: the paywall instead, never the camera (also when reached by a link or before the plan had loaded).
  if (!canUse('scan', gate)) return <Redirect href={{ pathname: '/paywall', params: { from: 'scan' } }} />;
  return <AfterConsent couple={couple.data} />;
}

// No photo leaves the phone, from the camera or the gallery, before this person agreed to send it to Anthropic
// (src/lib/scanConsent.ts). The camera permission is asked only after that, so the two questions don't stack.
function AfterConsent({ couple }: { couple: Couple }) {
  const { color } = useTheme();
  const styles = useStyles();
  const { state, grant } = useScanConsent(couple.me.id);
  if (state === 'loading') {
    return (
      <SafeAreaView style={[styles.safe, styles.centered]}>
        <ActivityIndicator color={color.ink} />
      </SafeAreaView>
    );
  }
  if (state === 'ask') return <Consent onAccept={grant} />;
  return <Camera couple={couple} />;
}

function Consent({ onAccept }: { onAccept: () => void }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const t = m.capture.scan.consent;
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <AddHeader mode="scan" />
      </View>
      <ScrollView contentContainerStyle={styles.explain}>
        <View style={styles.explainIcon}>
          <Icon name="sparkle" size={28} color={color.onPrimary} />
        </View>
        <Text style={[type.heading, { textAlign: 'center' }]} accessibilityRole="header">
          {t.title}
        </Text>
        <Text style={styles.lead}>{t.body}</Text>
        <Text style={styles.lead}>{t.notSent}</Text>
        <View style={{ alignSelf: 'stretch', gap: space[2] }}>
          <NavButton label={t.accept} onPress={onAccept} />
          <NavButton label={t.privacy} kind="secondary" onPress={() => router.push('/privacy')} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type ErrorKind = Exclude<ReceiptAnswer['kind'], 'receipt'> | 'photo';
type Phase = { kind: 'camera' } | { kind: 'reading' } | { kind: 'error'; error: ErrorKind };

/** The flash, right of the tabs: gold while on. */
function Flash({ on, onPress }: { on: boolean; onPress: () => void }) {
  const { m } = useI18n();
  const { color } = useTheme();
  const styles = useStyles();
  return (
    <PressScale
      accessibilityRole="switch"
      accessibilityLabel={m.capture.scan.flashA11y}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={[styles.round, on && { backgroundColor: color.gold }]}
    >
      <Icon name="bolt" size={18} color={on ? color.onBrandCoral : color.ink} />
    </PressScale>
  );
}

function Camera({ couple }: { couple: Couple }) {
  const { m, language } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const t = m.capture.scan;
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [torch, setTorch] = useState(false);
  const [phase, setPhase] = useState<Phase>({ kind: 'camera' });

  const write = () => router.replace('/expense/new');

  const read = async (photo: { uri: string; width: number; height: number }) => {
    setPhase({ kind: 'reading' });
    const shrunk = await shrinkPhoto(photo);
    if (shrunk.kind !== 'image') return setPhase({ kind: 'error', error: 'photo' });
    const today = daysAgo(0);
    const answer = await readReceipt({ image: shrunk.base64, today, language }, { currency: couple.currency });
    if (answer.kind !== 'receipt') return setPhase({ kind: 'error', error: answer.kind });
    setReceipt(readingFromAi(answer.receipt, { currency: couple.currency, today, language }));
    router.replace('/expense/receipt');
  };

  const shoot = async () => {
    if (!camera.current || !ready || phase.kind !== 'camera') return;
    try {
      const photo = await camera.current.takePictureAsync({ quality: 1, shutterSound: false });
      await read(photo);
    } catch {
      setPhase({ kind: 'error', error: 'photo' });
    }
  };

  const gallery = async () => {
    const picked = await pickFromLibrary();
    if (picked.kind === 'photo') await read(picked);
    else if (picked.kind === 'failed') setPhase({ kind: 'error', error: 'photo' });
  };

  // ─── Before the camera: explain, or say it was refused ───
  if (!permission) {
    return (
      <SafeAreaView style={[styles.safe, styles.centered]}>
        <ActivityIndicator color={color.ink} />
      </SafeAreaView>
    );
  }
  if (!permission.granted || unavailable) {
    const refused = !permission.granted && !permission.canAskAgain;
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.top}>
          <AddHeader mode="scan" />
        </View>
        <ScrollView contentContainerStyle={styles.explain}>
          <View style={styles.explainIcon}>
            <Icon name="camera" size={28} color={color.onPrimary} />
          </View>
          {unavailable ? (
            <Text style={styles.lead} accessibilityRole="alert">
              {t.cameraUnavailable}
            </Text>
          ) : (
            <>
              <Text style={[type.heading, { textAlign: 'center' }]} accessibilityRole="header">
                {t.permissionTitle}
              </Text>
              <Text style={styles.lead}>{refused ? t.permissionDenied : t.permissionWhy}</Text>
            </>
          )}
          <View style={{ alignSelf: 'stretch', gap: space[2] }}>
            {!unavailable &&
              (refused ? (
                <NavButton label={m.capture.openSettings} onPress={() => void Linking.openSettings()} />
              ) : (
                <NavButton label={t.permissionContinue} onPress={() => void requestPermission()} />
              ))}
            <NavButton label={t.choosePhoto} kind={unavailable ? 'primary' : 'secondary'} onPress={() => void gallery()} />
          </View>
        </ScrollView>
        {phase.kind !== 'camera' && <Overlay phase={phase} onRetry={() => setPhase({ kind: 'camera' })} onWrite={write} />}
      </SafeAreaView>
    );
  }

  // ─── The camera ───
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <AddHeader mode="scan" right={<Flash on={torch} onPress={() => setTorch((on) => !on)} />} />
      </View>
      <View style={styles.body}>
        <View style={styles.viewport}>
          <CameraView
            ref={camera}
            style={StyleSheet.absoluteFill}
            facing="back"
            enableTorch={torch}
            animateShutter
            onCameraReady={() => setReady(true)}
            onMountError={() => setUnavailable(true)}
          />
          <View style={styles.frame} aria-hidden pointerEvents="none">
            <View style={[styles.corner, styles.tl]} />
            <View style={[styles.corner, styles.tr]} />
            <View style={[styles.corner, styles.bl]} />
            <View style={[styles.corner, styles.br]} />
          </View>
          <View style={styles.scanLine} aria-hidden pointerEvents="none" />
        </View>

        <View style={styles.hint} accessibilityLiveRegion="polite">
          <View style={styles.hintIcon}>
            <Icon name="camera" size={18} color={color.onPrimary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[type.row, { fontSize: 15 }]}>{torch ? t.flashOn : t.frameHint}</Text>
            <Text style={[type.meta, { color: color.textSecondary }]}>{t.hintDetail}</Text>
          </View>
          <View style={[styles.readyDot, { backgroundColor: ready ? color.me : color.disabled }]} aria-hidden />
        </View>
      </View>

      <View style={styles.bottom}>
        <View style={styles.bottomBar}>
          <PressScale accessibilityRole="button" accessibilityLabel={t.galleryA11y} onPress={() => void gallery()} style={styles.side}>
            <Icon name="image" size={22} color={color.ink} />
          </PressScale>
          <PressScale
            accessibilityRole="button"
            accessibilityLabel={t.shutterA11y}
            accessibilityState={{ disabled: !ready }}
            disabled={!ready}
            onPress={() => void shoot()}
            style={[styles.shutter, !ready && { opacity: 0.6 }]}
          >
            <View style={styles.shutterInner} />
          </PressScale>
          <PressScale accessibilityRole="button" accessibilityLabel={m.capture.writeA11y} onPress={write} style={styles.side}>
            <Icon name="edit" size={20} color={color.ink} />
          </PressScale>
        </View>
        <Text style={[type.meta, { color: color.textSecondary, textAlign: 'center' }]}>{t.notSaved}</Text>
      </View>
      {phase.kind !== 'camera' && <Overlay phase={phase} onRetry={() => setPhase({ kind: 'camera' })} onWrite={write} />}
    </SafeAreaView>
  );
}

/** Reading, or why it couldn't be read, over the camera: always with a way to type the expense instead. */
function Overlay({ phase, onRetry, onWrite }: { phase: Exclude<Phase, { kind: 'camera' }>; onRetry: () => void; onWrite: () => void }) {
  const { m } = useI18n();
  const { color, type } = useTheme();
  const styles = useStyles();
  const t = m.capture.scan;
  return (
    <View style={styles.scrimFill}>
      <View style={styles.scrimBg} aria-hidden />
      <View style={styles.card} accessibilityLiveRegion="polite">
        {phase.kind === 'reading' ? (
          <>
            <ActivityIndicator color={color.ink} size="large" />
            <Text style={[type.row, { fontFamily: font.bodyBold, textAlign: 'center' }]}>{t.reading}</Text>
            <Text style={[type.label, { color: color.textSecondary, fontFamily: font.body, textAlign: 'center' }]}>{t.readingDetail}</Text>
          </>
        ) : (
          <>
            <Text style={[type.body, { textAlign: 'center' }]} accessibilityRole="alert">
              {t.errors[phase.error === 'premium' ? 'premium' : phase.error]}
            </Text>
            <View style={{ alignSelf: 'stretch', gap: space[2] }}>
              {phase.error !== 'limit' && phase.error !== 'premium' && <NavButton label={t.retry} kind="secondary" onPress={onRetry} />}
              <NavButton label={m.capture.locked.write} onPress={onWrite} />
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const CORNER = 30;

const useStyles = makeStyles(({ color, type }) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.background },
  centered: { justifyContent: 'center', alignItems: 'center' },
  top: { paddingHorizontal: space[5], paddingTop: space[1] },
  round: { width: touch, height: touch, borderRadius: touch / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
  body: { flex: 1, paddingHorizontal: space[5], paddingTop: 14, gap: space[3] },
  // The camera in a rounded frame (V3-Escanear): ink corners inside, the teal line across the middle.
  viewport: { flex: 1, maxHeight: 460, borderRadius: 26, overflow: 'hidden', backgroundColor: color.surface3 },
  frame: { position: 'absolute', top: 18, right: 18, bottom: 18, left: 18 },
  corner: { position: 'absolute', width: CORNER, height: CORNER, borderColor: color.ink },
  tl: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 14 },
  tr: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 14 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 14 },
  br: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 14 },
  scanLine: { position: 'absolute', top: '44%', left: 60, right: 60, height: 3, borderRadius: 2, backgroundColor: color.me },
  hint: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: 10, paddingLeft: space[3], paddingRight: space[4], borderRadius: 22, backgroundColor: color.surface },
  hintIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' },
  readyDot: { width: 12, height: 12, borderRadius: 6 },
  bottom: { gap: 10, paddingTop: space[4], paddingBottom: space[3] },
  bottomBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' },
  side: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
  shutter: { width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: color.ink, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 64, height: 64, borderRadius: 32, backgroundColor: color.ink },
  lead: { ...type.body, color: color.textSecondary, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  explain: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: space[4], padding: space[6] },
  explainIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: color.ink },
  scrimFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: space[6] },
  scrimBg: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: color.scrim, opacity: 0.55 },
  card: { alignSelf: 'stretch', alignItems: 'center', gap: space[3], padding: space[5], borderRadius: radius.card, backgroundColor: color.surface },
}));
