// The v3 press feedback (DESIGN_V3.md §6, §8): every touchable scales to 0.96 while pressed. A drop-in for
// Pressable; with Reduce Motion on it stays still. Haptics join with the next store build (expo-haptics is native).
import { useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { easeOut, motion, useReduceMotion } from './motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style'> & {
  /** A plain style (no function form). Under Link asChild pass a flattened object: Link checks this prop itself. */
  style?: StyleProp<ViewStyle>;
  /** Pressed scale; 1 turns the effect off (large surfaces like rows). */
  scaleTo?: number;
};

export function PressScale({ style, scaleTo = motion.press.scale, onPressIn, onPressOut, disabled, ...rest }: Props) {
  const reduce = useReduceMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const animate = (to: number) =>
    Animated.timing(scale, { toValue: to, duration: motion.press.ms, easing: easeOut, useNativeDriver: Platform.OS !== 'web' }).start();

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(e: GestureResponderEvent) => {
        if (!reduce && !disabled && scaleTo !== 1) animate(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        if (!reduce && scaleTo !== 1) animate(1);
        onPressOut?.(e);
      }}
      style={StyleSheet.flatten([style, { transform: [{ scale }] }])}
    />
  );
}
