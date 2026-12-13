// The MitiMiti logo in the app: Miti (the mascot) and the two-colour wordmark.
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { mitiSvg, mitiWaitingSvg, type MitiFace } from '@/lib/miti';
import { useReduceMotion } from './motion';
import { font } from './tokens';
import { useTheme } from './theme';

export type { MitiFace } from '@/lib/miti';

interface MitiProps {
  size: number;
  /** Which face (DESIGN_V3.md §7). `contento` by default. */
  face?: MitiFace;
  /**
   * Let Miti move with the face's own loop: contento floats, feliz jumps, atento tilts, dormido breathes. Off by
   * default, so screens opt in as they move to v3. Always still with Reduce Motion on.
   */
  animated?: boolean;
  /** Informative Miti (e.g. "Miti feliz" after saving) gets an image role and this label; otherwise decorative. */
  label?: string;
}

// One loop per face: [duration of a full cycle in ms, how the 0 → 1 → 0 progress maps to a transform].
const LOOP_MS: Record<MitiFace, number> = { contento: 3000, feliz: 1400, atento: 2600, dormido: 3500 };

/** Miti. Decorative unless `label` is given: then the wordmark or title next to it doesn't have to carry the name. */
export function Miti({ size, face = 'contento', animated = false, label }: MitiProps) {
  const reduce = useReduceMotion();
  const moving = animated && !reduce;
  const [t] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!moving) {
      t.setValue(0);
      return;
    }
    const half = LOOP_MS[face] / 2;
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(t, { toValue: 1, duration: half, easing: ease, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(t, { toValue: 0, duration: half, easing: ease, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [moving, face, t]);

  const transform = !moving
    ? []
    : face === 'contento'
      ? [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.03] }) }]
      : face === 'feliz'
        ? [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.08] }) }]
        : face === 'atento'
          ? [{ rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] }) }]
          : [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) }];

  const a11y = label ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel: label } : { 'aria-hidden': true as const };

  return (
    <View {...a11y}>
      <Animated.View style={{ transform }}>
        <SvgXml xml={mitiSvg(size, { ariaHidden: false, face })} width={size} height={size} />
      </Animated.View>
    </View>
  );
}

/**
 * Miti a medias: your half and a dashed outline for your partner's, while the couple isn't complete (V3-Esperando,
 * V3-Invitar, V3-Unirse). Decorative; floats like contento when `animated`, still with Reduce Motion.
 */
export function MitiWaiting({ size, animated = false, pendingFill }: { size: number; animated?: boolean; pendingFill?: string }) {
  const reduce = useReduceMotion();
  const moving = animated && !reduce;
  const [t] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!moving) {
      t.setValue(0);
      return;
    }
    const half = LOOP_MS.contento / 2;
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(t, { toValue: 1, duration: half, easing: ease, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(t, { toValue: 0, duration: half, easing: ease, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [moving, t]);

  const transform = moving ? [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.03] }) }] : [];
  return (
    <View aria-hidden>
      <Animated.View style={{ transform }}>
        <SvgXml xml={mitiWaitingSvg(size, { pendingFill })} width={size} height={size} />
      </Animated.View>
    </View>
  );
}

/** "MitiMiti" in Fredoka, green then coral, for the dark brand and hero surfaces (Welcome). */
/** `onBackground` uses the logo colours checked on the app background (cream / dark); the default suits ink. */
export function Wordmark({ size = 28, onBackground = false }: { size?: number; onBackground?: boolean }) {
  const { color } = useTheme();
  return (
    <Text accessibilityRole="header" accessibilityLabel="MitiMiti" style={{ fontFamily: font.brand, fontSize: size, lineHeight: size * 1.2 }}>
      <Text style={{ color: onBackground ? color.logoMe : color.wordmarkGreen }}>Miti</Text>
      <Text style={{ color: onBackground ? color.logoPartner : color.wordmarkCoral }}>Miti</Text>
    </Text>
  );
}
