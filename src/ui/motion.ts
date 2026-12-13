// Motion, v3 (docs/design-v3/DESIGN_V3.md §8): short, under a second, confirming what happened. Built on React
// Native's Animated (no native module, so it ships over the air). With Reduce Motion on, nothing moves.
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Easing } from 'react-native';

/** The house curve, cubic-bezier(.2,.8,.2,1). */
export const easeOut = Easing.bezier(0.2, 0.8, 0.2, 1);

export const motion = {
  /** Every button and link while pressed. */
  press: { scale: 0.96, ms: 140 },
  /** Sheets, toasts, rows entering: up 14 px and fade in; rows stagger 50 ms. */
  rise: { dy: 14, ms: 500, stagger: 50 },
  /** Badges, medals, new figures: 0.6 → 1.06 → 1. */
  pop: { ms: 500 },
  /** Progress and budget bars growing from 0. */
  fill: { ms: 1000 },
  /** Chip colour, switch knob. */
  stateChange: { ms: 200 },
  /** Confirmation toasts close on their own after this. */
  toastAutoClose: { ms: 2800 },
  /** Papers 8 × 12 falling once, only for big moments (quedar a mano). Never with Reduce Motion. */
  confetti: { pieces: 22, msMin: 2600, msMax: 4000 },
} as const;

/** True while the person has Reduce Motion on (iOS) / Remove animations (Android). Follows changes live. */
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((on) => alive && setReduce(on))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}
