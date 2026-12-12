// The v3 tab bar (DESIGN_V3.md §6): a `hero` pill floating over the screen's bottom, icons only (each tab still has
// its spoken name), with the "+" as a raised circle in the middle. Tabs stay Inicio · Movimientos · + · Resumen ·
// Ajustes until Metas exists (docs/DESIGN.md D8). Pressing a tab emits the same events as the stock bar, so the "+"
// listener in (tabs)/_layout.tsx still opens the full form.
import type { BottomTabBarProps } from 'expo-router/tabs';
import { createContext, useContext, useEffect, useId, useState } from 'react';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Icon } from './Icon';
import { PressScale } from './Press';
import { space } from './tokens';
import { makeStyles, useTheme } from './theme';

const BAR = 64;
const TAB = 48;
const ADD = 60;
/** The ring in the background colour around the "+"; the circle sits 16 px above the bar's centre. */
const RING = 5;
const ADD_OUTER = ADD + RING * 2;
/** The bar's distance from the bottom edge: just over the home indicator, never flush with the edge. */
const barBottom = (insetBottom: number) => Math.max(insetBottom - 4, 14);

/** Bottom space a tab screen leaves free so its last card can scroll out from under the bar. */
export function tabBarSpace(insetBottom: number) {
  return barBottom(insetBottom) + BAR + space[5];
}

/** True inside the tab navigator: Screen adds `tabBarSpace` under its content there. */
export const InTabs = createContext(false);
export const useInTabs = () => useContext(InTabs);

export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const { color } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const fadeId = useId();
  const keyboard = useKeyboardShown();
  // Out of the way while typing (Movimientos' search): on Android the bar would ride up on the keyboard.
  if (keyboard) return null;

  const bottom = barBottom(insets.bottom);
  const press = (index: number) => {
    const route = state.routes[index];
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (state.index !== index && !event.defaultPrevented) navigateToTab(route.key);
  };
  const longPress = (index: number) => emitter.emit({ type: 'tabLongPress', target: state.routes[index].key });
  const addIndex = state.routes.findIndex((r) => r.name === 'add');

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { height: tabBarSpace(insets.bottom) + space[3] }]}>
      {/* The content fades into the background behind the bar. */}
      <Svg pointerEvents="none" width="100%" height="100%" style={StyleSheet.absoluteFill} aria-hidden>
        <Defs>
          <LinearGradient id={fadeId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color.background} stopOpacity={0} />
            <Stop offset="0.62" stopColor={color.background} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${fadeId})`} />
      </Svg>
      <View accessibilityRole="tablist" style={[styles.bar, { bottom }]}>
        {state.routes.map((route, index) => {
          if (index === addIndex) return <View key={route.key} style={styles.gap} />;
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          return (
            <PressScale
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={options.tabBarAccessibilityLabel ?? options.title}
              accessibilityState={{ selected: focused }}
              onPress={() => press(index)}
              onLongPress={() => longPress(index)}
              style={StyleSheet.flatten([styles.tab, focused && styles.tabOn])}
            >
              {options.tabBarIcon?.({ focused, color: focused ? color.onHero : color.iconOff, size: 22 })}
            </PressScale>
          );
        })}
      </View>
      {addIndex >= 0 && (
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={descriptors[state.routes[addIndex].key].options.tabBarAccessibilityLabel}
          onPress={() => press(addIndex)}
          style={StyleSheet.flatten([styles.add, { bottom: bottom + (BAR - ADD_OUTER) / 2 + 16 }])}
        >
          <Icon name="plus" size={26} color={color.onHero} />
        </PressScale>
      )}
    </View>
  );
}

function useKeyboardShown() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setShown(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setShown(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return shown;
}

const useStyles = makeStyles(({ color }) => StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bar: {
    position: 'absolute',
    left: space[5],
    right: space[5],
    height: BAR,
    borderRadius: BAR / 2,
    backgroundColor: color.hero,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 6,
  },
  tab: { width: TAB, height: TAB, borderRadius: TAB / 2, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: color.heroRaised },
  gap: { width: ADD + 4 },
  // The ring in the background colour cuts the circle out of the bar behind it.
  add: {
    position: 'absolute',
    alignSelf: 'center',
    width: ADD_OUTER,
    height: ADD_OUTER,
    borderRadius: ADD_OUTER / 2,
    borderWidth: RING,
    borderColor: color.background,
    backgroundColor: color.hero,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: color.scrim,
    shadowOpacity: 0.28,
    shadowRadius: 11,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
}));
