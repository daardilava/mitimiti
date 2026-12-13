// Confetti, v3 (DESIGN_V3.md §8–9): papers 8 × 12 in the couple's colours fall once over 2.6–4 s. Only for big moments
// (today: ending up even on Pago registrado). Decorative: hidden from screen readers, never takes a touch, and with
// Reduce Motion nothing is drawn at all.
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { motion, useReduceMotion } from '@/ui/motion';
import { useTheme } from '@/ui/theme';

/** Same layout on every render: a small fixed sequence instead of Math.random. */
function seeded(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function Confetti({ height = 560 }: { height?: number }) {
  const reduce = useReduceMotion();
  const { color } = useTheme();
  const palette = [color.me, color.partner, color.gold];
  // Made once per mount (the house pattern for Animated values): each paper's value and its fixed path.
  const [pieces] = useState(() =>
    Array.from({ length: motion.confetti.pieces }, (_, i) => ({
      progress: new Animated.Value(0),
      left: `${Math.round(seeded(i, 1) * 96)}%` as const,
      startY: -20 - seeded(i, 2) * 120,
      drift: (seeded(i, 3) - 0.5) * 60,
      turns: 1 + Math.round(seeded(i, 4) * 2),
      ms: motion.confetti.msMin + seeded(i, 5) * (motion.confetti.msMax - motion.confetti.msMin),
      delay: seeded(i, 6) * 300,
      tone: i % 3,
    })),
  );

  useEffect(() => {
    if (reduce) return;
    const run = Animated.parallel(
      pieces.map((p) =>
        Animated.timing(p.progress, { toValue: 1, duration: p.ms, delay: p.delay, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ),
    );
    run.start();
    return () => run.stop();
  }, [reduce, pieces]);

  if (reduce) return null;
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.layer, { height }]}>
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={[
            styles.paper,
            {
              left: p.left,
              backgroundColor: palette[p.tone],
              opacity: p.progress.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateY: p.progress.interpolate({ inputRange: [0, 1], outputRange: [p.startY, height] }) },
                { translateX: p.progress.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
                { rotate: p.progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.turns * 360}deg`] }) },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  paper: { position: 'absolute', top: 0, width: 8, height: 12, borderRadius: 2 },
});
