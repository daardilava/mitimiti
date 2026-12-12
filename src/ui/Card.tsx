// v3 cards (DESIGN_V3.md §6): `surface`, radius 22, padding 16. `highlight` is the one hero card a screen may have
// (near-black in light, raised grey in dark); its text uses onHero / onInk.
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, space } from './tokens';
import { makeStyles } from './theme';

export function Card({ highlight, style, children }: { highlight?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const styles = useStyles();
  return <View style={[styles.card, highlight && styles.hero, style]}>{children}</View>;
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.card, padding: space[4], gap: space[3] },
  hero: { backgroundColor: color.hero, borderRadius: radius.cardLarge },
}));
