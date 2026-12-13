// Design tokens, v3 (docs/design-v3/DESIGN_V3.md §2): a light and a dark palette with the same names.
// Screens read colours through useTheme() (src/ui/theme.tsx), never from here directly; no raw hex in components.
// src/ui/__tests__/tokens.test.ts checks every text and mark pair in both palettes against WCAG (4.5:1 text, 3:1
// large text and graphics).

const light = {
  /** Main text and selected chips. Primary actions use the separate forest-green `action` token in v4. */
  ink: '#121212',
  /** V4 primary action: deep botanical green, distinct from both people's teal/coral identity colours. */
  action: '#254B3D',
  onAction: '#FFFFFF',
  /** Text and icons on `ink` fills. */
  onPrimary: '#FFFFFF',
  /** Warm cream behind every screen. */
  background: '#EDEDE6',
  surface: '#FFFFFF',
  /** Inactive chips, segmented track, rows inside cards. */
  surface2: '#F1F1EB',
  /** The back card of a stack (Inicio). */
  surface3: '#E0E0D8',
  line: '#ECECE5',
  fieldBorder: '#D9D9D3',
  /** Strong secondary text, text buttons ("Deshacer este pago"). */
  textStrong2: '#3D3D38',
  textSecondary: '#55554E',
  /** Small labels and placeholders. */
  textTertiary: '#67675F',
  /** Inactive tab labels on the current light tab bar (passes 4.5:1 on surface). */
  tabInactive: '#67675F',
  /** Inactive icons and chevrons on cards and on hero, never text (3:1 there). On the cream background it is 2.8:1:
   * use `textTertiary` for icons drawn straight on the background. */
  iconOff: '#8E8E86',
  /** Switch track off; disabled controls. Not for text that must be read. */
  disabled: '#C9C9C1',
  /** You: teal, Miti's left half. Fills and marks (bars, dots, switch on); `meText` for text. */
  me: '#0E8C7A',
  /** Your avatar fill, and its letter: white in both modes (#F2F2EE on it would be 4.3:1). */
  meAvatar: '#0C8070',
  onMeAvatar: '#FFFFFF',
  /** Teal text on surfaces and the background (links, "Escribir"). */
  meText: '#0A6E60',
  /** Info notices and recurring expenses; `meTintText` on it. */
  meTint: '#DDEFEA',
  meTintText: '#0A4F45',
  /** Your partner: coral, Miti's right half. Text on coral is always `onBrandCoral` (#121212), never white. */
  partner: '#FF8C6E',
  partnerTint: '#FFE3DA',
  partnerText: '#A3361C',
  /** Payments, "te deben", budget on track. Was a green; v3 (D3) makes teal mean *you*, and the old green was 1.2:1
   * from it, so these now point at neutral ink: the words beside them ("Pago", "Te deben", "Quedan") say it. The
   * names stay so screens keep compiling; new UI uses `ink` / `surface2` directly. */
  positive: '#121212',
  onPositive: '#FFFFFF',
  positiveText: '#121212',
  positiveTint: '#F1F1EB',
  warning: '#B7791F',
  warningText: '#8A5A00',
  /** "Debes", errors, over budget: text and bars. */
  negative: '#A3361C',
  negativeTint: '#FBE4DD',
  /** The delete button's fill, and its text. */
  danger: '#A3361C',
  onDanger: '#FFFFFF',
  info: '#1A3F94',
  infoTint: '#E3E9F8',
  neutralTint: '#F1F1EB',
  /** Shields, medals, Miti's star (graphics only); `goldText` on `goldTint` for the shield counter chip. */
  gold: '#F3C64B',
  goldTint: '#FFF4D4',
  goldText: '#6B4700',
  /** The one highlighted card per screen and the tab bar: near-black in light, a raised grey in dark. */
  hero: '#121212',
  onHero: '#FFFFFF',
  /** Active tab pill, icon circles and tracks on hero. */
  heroRaised: '#2A2A28',
  /** Borders on hero surfaces (the outline button on Welcome). */
  heroLine: '#3A3A37',
  /** Text on hero cards: secondary, then tertiary. */
  onInk: '#CFCFC7',
  onInkMuted: '#9C9C94',
  /** Bars on hero cards: track, and the three states (≥ 3:1 on hero; red↔amber is close for deutan, so the status
   * text always rides along). */
  inkTrack: '#2A2A28',
  positiveOnInk: '#CFCFC7',
  warningOnInk: '#B8861A',
  negativeOnInk: '#FF9B80',
  /** The MitiMiti wordmark on hero surfaces: brand teal, lifted to read on ink, and brand coral. */
  wordmarkGreen: '#3DC4A6',
  wordmarkCoral: '#FF8C6E',
  /** The small wordmark on Inicio's header, on the background: brand teal and coral ink in light, the lifted pair in
   * dark. A logotype (WCAG 1.4.3 exempt), still held to 3:1 in tokens.test.ts. */
  logoMe: '#0E8C7A',
  logoPartner: '#E4572E',
  /** Welcome, the brand screen (same in both modes): near-black behind, the coral "Crear cuenta" with ink text. */
  brandInk: '#121212',
  brandCoral: '#FF8C6E',
  onBrandCoral: '#121212',
  /** Outline button and slogan on brandInk. */
  brandLine: '#3A3A37',
  onBrandInk: '#CFCFC7',
  /** Miti's eyes and mouth: the old Tinta navy, the same in both modes. */
  mitiInk: '#1A2238',
  /** The switch: knob, and the track when off (on, the track is `me`). Off is a mid grey, not `disabled`, so the
   * control's state reads at 3:1 (WCAG 1.4.11). */
  switchKnob: '#FFFFFF',
  switchOff: '#80807A',
  /** Behind sheets and dialogs (at partial opacity). */
  scrim: '#121212',
};

export type Palette = Record<keyof typeof light, string>;

const dark: Palette = {
  ink: '#F2F2EE',
  action: '#C4D8CB',
  onAction: '#17251E',
  onPrimary: '#121212',
  background: '#101113',
  surface: '#1C1D21',
  surface2: '#26272B',
  surface3: '#2A2B2F',
  line: '#2C2D31',
  fieldBorder: '#3A3B40',
  textStrong2: '#C9C9C1',
  textSecondary: '#B0B0A8',
  textTertiary: '#A3A39B',
  tabInactive: '#A3A39B',
  iconOff: '#8E8E86',
  disabled: '#4A4B50',
  me: '#0E8C7A',
  meAvatar: '#0C8070',
  onMeAvatar: '#FFFFFF',
  meText: '#4CC9AF',
  meTint: '#16332E',
  meTintText: '#7FD9C4',
  partner: '#FF8C6E',
  partnerTint: '#3A2420',
  partnerText: '#FFB8A6',
  positive: '#F2F2EE',
  onPositive: '#121212',
  positiveText: '#F2F2EE',
  positiveTint: '#26272B',
  warning: '#C9922C',
  warningText: '#E9B95C',
  negative: '#FF9B80',
  negativeTint: '#3A2420',
  danger: '#FF9B80',
  onDanger: '#121212',
  info: '#9DB7F5',
  infoTint: '#1D2945',
  neutralTint: '#26272B',
  gold: '#F3C64B',
  goldTint: '#3A3220',
  goldText: '#F3DFA8',
  hero: '#232428',
  onHero: '#F2F2EE',
  heroRaised: '#3A3B40',
  heroLine: '#3A3B40',
  onInk: '#CFCFC7',
  onInkMuted: '#A3A39B',
  inkTrack: '#3A3B40',
  positiveOnInk: '#CFCFC7',
  warningOnInk: '#B8861A',
  negativeOnInk: '#FF9B80',
  wordmarkGreen: '#3DC4A6',
  wordmarkCoral: '#FF8C6E',
  logoMe: '#3DC4A6',
  logoPartner: '#FF8C6E',
  brandInk: '#121212',
  brandCoral: '#FF8C6E',
  onBrandCoral: '#121212',
  brandLine: '#3A3A37',
  onBrandInk: '#CFCFC7',
  mitiInk: '#1A2238',
  switchKnob: '#F2F2EE',
  switchOff: '#7A7A73',
  scrim: '#000000',
};

export type Scheme = 'light' | 'dark';

export const palettes: Record<Scheme, Palette> = { light, dark };

export type CategoryId = 'super' | 'comida' | 'casa' | 'servicios' | 'transporte' | 'ocio' | 'viajes' | 'regalos' | 'otros';

/** Names and icons; the colours per scheme are in `categoryColors` (and merged by useTheme()). */
export const categoryInfo: Record<CategoryId, { name: string; icon: string }> = {
  super: { name: 'Súper', icon: 'cart' },
  comida: { name: 'Comida fuera', icon: 'food' },
  casa: { name: 'Casa', icon: 'home' },
  servicios: { name: 'Servicios', icon: 'bolt' },
  transporte: { name: 'Transporte', icon: 'car' },
  ocio: { name: 'Salidas', icon: 'ticket' },
  viajes: { name: 'Viajes', icon: 'plane' },
  regalos: { name: 'Regalos', icon: 'gift' },
  otros: { name: 'Otros', icon: 'dots' },
};

/** `color` draws the icon and bars; `tint` is the icon's tile. Dark: lighter hues on deep tints. */
export const categoryColors: Record<Scheme, Record<CategoryId, { color: string; tint: string }>> = {
  light: {
    super: { color: '#2E7D5B', tint: '#E1F1E8' },
    comida: { color: '#B4501F', tint: '#FBE6DA' },
    casa: { color: '#3E4BA0', tint: '#E3E6F7' },
    servicios: { color: '#8A6100', tint: '#F7EDCF' },
    transporte: { color: '#22668A', tint: '#DDEDF5' },
    ocio: { color: '#83347F', tint: '#F3E1F2' },
    viajes: { color: '#17706F', tint: '#DAF0EF' },
    regalos: { color: '#A8304F', tint: '#F8E0E6' },
    otros: { color: '#4D525C', tint: '#E8EAED' },
  },
  dark: {
    super: { color: '#5CBF8E', tint: '#173327' },
    comida: { color: '#EF8A57', tint: '#3B2419' },
    casa: { color: '#97A3F2', tint: '#232846' },
    servicios: { color: '#D9A92E', tint: '#36301A' },
    transporte: { color: '#5FB0DA', tint: '#162E3B' },
    ocio: { color: '#D584D0', tint: '#35203A' },
    viajes: { color: '#4DBDB9', tint: '#14322F' },
    regalos: { color: '#EE7F9B', tint: '#3A1E27' },
    otros: { color: '#A3A9B3', tint: '#2A2E35' },
  },
};

export type Categories = Record<CategoryId, { name: string; icon: string; color: string; tint: string }>;

/** Light category names, icons and colours, for pure code (src/lib) that only needs the names. */
export const categories: Categories = Object.fromEntries(
  (Object.keys(categoryInfo) as CategoryId[]).map((id) => [id, { ...categoryInfo[id], ...categoryColors.light[id] }]),
) as Categories;

/**
 * The avatar characters (src/ui/AvatarArt.tsx). `fur` is the head, `accent` ears / markings, `light` muzzle, belly
 * or face, `detail` a nose, beak or snout. They stay the same in both modes; only the tile behind them changes.
 * Decorative: every avatar sits next to the person's name, so none of these carries meaning on its own.
 */
export const avatarArt = {
  /** Pupils, noses, mouths and whiskers. */
  ink: '#23252B',
  /** Eye whites and highlights. */
  white: '#FFFFFF',
  cheek: '#FF8FA3',
  tongue: '#F4677F',
  characters: {
    fox: { fur: '#F2853A', accent: '#3B2A22', light: '#FFF4E8', detail: '#23252B' },
    cat: { fur: '#9AA3B5', accent: '#6E7891', light: '#EEF1F6', detail: '#F49AAE' },
    bear: { fur: '#A86B3F', accent: '#7E4C2A', light: '#E7BE93', detail: '#3B2A22' },
    panda: { fur: '#F7F7F5', accent: '#2C2D33', light: '#FFFFFF', detail: '#2C2D33' },
    owl: { fur: '#8466DA', accent: '#5F44B3', light: '#D5C8FA', detail: '#F5A631' },
    frog: { fur: '#5BC466', accent: '#3F9E4A', light: '#D3F2B6', detail: '#2E7A38' },
    bunny: { fur: '#F1E9EE', accent: '#D9C9D3', light: '#FFFFFF', detail: '#F49AAE' },
    penguin: { fur: '#33425F', accent: '#24304A', light: '#FFFFFF', detail: '#F5A631' },
    pig: { fur: '#F7AFC0', accent: '#EA8BA3', light: '#FCD3DD', detail: '#C9607C' },
    tiger: { fur: '#F7A533', accent: '#2C2D33', light: '#FFF6E6', detail: '#2C2D33' },
    dog: { fur: '#DDAA70', accent: '#8C5A33', light: '#F6E3C8', detail: '#23252B' },
    mouse: { fur: '#A4AABA', accent: '#F7B3C2', light: '#E6E9EF', detail: '#F28AA2' },
  },
} as const;

/** The tile behind each character: soft in light mode, deep in dark mode, so the head stands out in both. */
export const avatarTiles: Record<Scheme, Record<keyof typeof avatarArt.characters, string>> = {
  light: {
    fox: '#CFE6F7',
    cat: '#FBE3C4',
    bear: '#D7EDC9',
    panda: '#9ED3AE',
    owl: '#FCE2A6',
    frog: '#C9DBF8',
    bunny: '#C7B4F0',
    penguin: '#BFE7F2',
    pig: '#D5EFC6',
    tiger: '#CFE0F5',
    dog: '#CDE6F2',
    mouse: '#F9D9A8',
  },
  dark: {
    fox: '#183447',
    cat: '#3D2E1A',
    bear: '#1F3A1C',
    panda: '#1C3D2A',
    owl: '#3B3017',
    frog: '#1C2B47',
    bunny: '#2E2450',
    penguin: '#2F6A80',
    pig: '#22381C',
    tiger: '#1A2B45',
    dog: '#173544',
    mouse: '#3D2D18',
  },
};

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 12: 48 } as const;

/** v3 (D7): cards 22, sheets 26, category tiles 14. Buttons become pills in the shared components step; until then
 * `control` keeps today's 14 so inputs and buttons don't change shape one screen at a time. */
export const radius = { tile: 14, control: 14, option: 16, notice: 18, card: 22, cardLarge: 26, sheet: 26, pill: 28 } as const;

/** Button sizes (DESIGN_V3.md §6): pills, radius half the height. */
export const button = { primary: 56, secondary: 52, danger: 54 } as const;

/** The Premium crown: gold gradient (140°) with a cream crown. Artwork, the same in both modes. */
export const crownArt = { stops: ['#FFF1BF', '#F3C64B', '#D49A16', '#A8700A'], crown: '#FFFDF5', edge: '#A8700A' } as const;

/** v3 (D6): Hanken Grotesk everywhere, Fredoka 600 only for the wordmark. Loaded in src/app/_layout.tsx. */
export const font = {
  /** Only the MitiMiti wordmark. */
  brand: 'Fredoka_600SemiBold',
  /** Titles and big amounts. */
  display: 'HankenGrotesk_700Bold',
  body: 'HankenGrotesk_400Regular',
  bodyMedium: 'HankenGrotesk_500Medium',
  bodySemi: 'HankenGrotesk_600SemiBold',
  bodyBold: 'HankenGrotesk_700Bold',
} as const;

/**
 * Text styles. Each carries the palette's ink as its colour: React Native has no inherited text colour, so a Text
 * without one would be black, which disappears in dark mode. A colour set after it still wins.
 */
export function textStyles(c: Palette) {
  return {
    balance: { fontFamily: font.display, fontSize: 52, letterSpacing: -0.8, color: c.ink },
    hero: { fontFamily: font.display, fontSize: 44, letterSpacing: -0.6, color: c.ink },
    /** Tab titles and large onboarding titles (v3 tab title: 28 / 600, tight). */
    screenTitle: { fontFamily: font.bodySemi, fontSize: 28, letterSpacing: -0.8, color: c.ink },
    heading: { fontFamily: font.display, fontSize: 20, color: c.ink },
    /** Second-level headers, centred. */
    bar: { fontFamily: font.bodyBold, fontSize: 17, color: c.ink },
    /** v3 scale (DESIGN_V3.md §3) for screens as they are restyled. Figures are tabular. */
    figureHero: { fontFamily: font.display, fontSize: 60, lineHeight: 62, letterSpacing: -2.4, fontVariant: ['tabular-nums'] as 'tabular-nums'[], color: c.ink },
    figureLarge: { fontFamily: font.display, fontSize: 44, lineHeight: 47, letterSpacing: -1.8, fontVariant: ['tabular-nums'] as 'tabular-nums'[], color: c.ink },
    figureMedium: { fontFamily: font.display, fontSize: 30, lineHeight: 33, letterSpacing: -1.2, fontVariant: ['tabular-nums'] as 'tabular-nums'[], color: c.ink },
    celebration: { fontFamily: font.display, fontSize: 30, letterSpacing: -0.9, color: c.ink },
    sheetTitle: { fontFamily: font.bodyBold, fontSize: 19, color: c.ink },
    button: { fontFamily: font.bodyBold, fontSize: 16, color: c.ink },
    meta: { fontFamily: font.bodyMedium, fontSize: 12, color: c.ink },
    row: { fontFamily: font.bodySemi, fontSize: 16, color: c.ink },
    body: { fontFamily: font.body, fontSize: 16, lineHeight: 24, color: c.ink },
    label: { fontFamily: font.bodySemi, fontSize: 13, color: c.ink },
    effect: { fontFamily: font.bodyBold, fontSize: 12, color: c.ink },
    // Slightly tight so "Movimientos" fits a fifth of a 390 px phone without an ellipsis.
    tab: { fontFamily: font.bodyBold, fontSize: 11, letterSpacing: -0.2 },
  } as const;
}

export type TextStyles = ReturnType<typeof textStyles>;

/**
 * For inputs that draw their own border or underline: on web, Chrome's focus ring uses `outline-style: auto`, which
 * ignores `outline-width`, so it has to be turned off by style. React Native's types don't list 'none'; native ignores it.
 */
export const noFocusRing = { outlineStyle: 'none' } as unknown as { outlineWidth: number };

/** Minimum touch target in px. */
export const touch = 44;
