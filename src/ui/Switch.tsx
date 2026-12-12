// The v3 switch (DESIGN_V3.md §6): track 48 × 28, knob 22, teal when on. A real switch for screen readers, with a
// 52 × 44 hit area. The label is the visible text next to it; pass it so the switch is named.
import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet } from 'react-native';
import { easeOut, motion, useReduceMotion } from './motion';
import { makeStyles } from './theme';

const TRACK_W = 48;
const TRACK_H = 28;
const KNOB = 22;
const TRAVEL = TRACK_W - KNOB - (TRACK_H - KNOB);

export function Switch({ value, onValueChange, label, disabled }: { value: boolean; onValueChange: (next: boolean) => void; label: string; disabled?: boolean }) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const [x] = useState(() => new Animated.Value(value ? 1 : 0));

  useEffect(() => {
    if (reduce) {
      x.setValue(value ? 1 : 0);
      return;
    }
    Animated.timing(x, { toValue: value ? 1 : 0, duration: motion.stateChange.ms, easing: easeOut, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [value, reduce, x]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={[styles.hit, disabled && { opacity: 0.4 }]}
    >
      <Animated.View style={[styles.track, value ? styles.on : styles.off]}>
        <Animated.View style={[styles.knob, { transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, TRAVEL] }) }] }]} />
      </Animated.View>
    </Pressable>
  );
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  hit: { width: 52, height: 44, alignItems: 'center', justifyContent: 'center' },
  track: { width: TRACK_W, height: TRACK_H, borderRadius: TRACK_H / 2, padding: (TRACK_H - KNOB) / 2 },
  on: { backgroundColor: color.me },
  off: { backgroundColor: color.switchOff },
  knob: { width: KNOB, height: KNOB, borderRadius: KNOB / 2, backgroundColor: color.switchKnob },
}));
