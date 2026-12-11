// The v3 progress bar (DESIGN_V3.md §6): a `surface2` track with one or more segments that grow in (`fill`).
// You first, partner second, when it shows the two of you. Decorative: the figures beside it say the same.
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { segmentWidths } from '@/lib/progress';
import { easeOut, motion, useReduceMotion } from './motion';
import { makeStyles } from './theme';

export interface Segment {
  /** Share of the whole bar, 0–1. Segments past 1 in total are cut off. */
  value: number;
  color: string;
}

export function ProgressBar({ segments, height = 8, track }: { segments: Segment[]; height?: number; track?: string }) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const [grow] = useState(() => new Animated.Value(reduce ? 1 : 0));
  // Grow again only when what the bar shows changes.
  const key = segments.map((s) => `${s.value}:${s.color}`).join('|');

  useEffect(() => {
    if (reduce) {
      grow.setValue(1);
      return;
    }
    grow.setValue(0);
    // Width can't use the native driver, so this one runs in JS (a single 1 s animation per bar).
    Animated.timing(grow, { toValue: 1, duration: motion.fill.ms, easing: easeOut, useNativeDriver: false }).start();
  }, [reduce, grow, key]);

  const widths = segmentWidths(segments.map((s) => s.value));
  return (
    <View aria-hidden style={[styles.track, { height, borderRadius: height / 2 }, track ? { backgroundColor: track } : null]}>
      {segments.map((s, i) => {
        const v = widths[i];
        if (v === 0) return null;
        const width = grow.interpolate({ inputRange: [0, 1], outputRange: ['0%', `${v * 100}%`] });
        return <Animated.View key={i} style={{ width, backgroundColor: s.color }} />;
      })}
    </View>
  );
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  track: { flexDirection: 'row', overflow: 'hidden', backgroundColor: color.surface2 },
}));
