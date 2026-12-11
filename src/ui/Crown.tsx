// The v3 Premium crown (DESIGN_V3.md §6): a gold coin with a cream crown, shown on Free next to Premium features.
// Artwork (crownArt in tokens.ts), the same in both modes. Decorative: the word "Premium" always rides along.
import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { crownArt } from './tokens';

export function Crown({ size = 18 }: { size?: number }) {
  // Each crown needs its own gradient id: on web, two SVGs sharing an id draw from the first one.
  const id = `crown${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View aria-hidden style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Defs>
          {/* 140°: from the top left to the bottom right. */}
          <LinearGradient id={id} x1="0.18" y1="0.1" x2="0.82" y2="0.9">
            {crownArt.stops.map((c, i) => (
              <Stop key={c} offset={i / (crownArt.stops.length - 1)} stopColor={c} />
            ))}
          </LinearGradient>
        </Defs>
        <Circle cx={12} cy={12} r={11.25} fill={`url(#${id})`} stroke={crownArt.edge} strokeOpacity={0.35} strokeWidth={0.75} />
        <Path d="M6.5 15.6h11M7.2 13.6L6.5 8.4l3.3 2.6L12 7l2.2 4 3.3-2.6-.7 5.2z" fill={crownArt.crown} stroke={crownArt.crown} strokeWidth={1.2} strokeLinejoin="round" strokeLinecap="round" />
      </Svg>
    </View>
  );
}
