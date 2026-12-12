// PROPOSAL — v3 palettes for src/ui/tokens.ts (see MIGRATION.md §2).
// Same keys as today's `light` / `dark`, so screens keep compiling; new keys are marked NEW and must be added to the
// `Palette` type. Values marked UNCHANGED wait for decision D3 (what "settled" looks like once teal means "you").
// After pasting: run `npx vitest run tokens` and fix any pair that fails WCAG in either mode.
// Pre-checked: every text pair passes 4.5:1 in both modes. Known exception, same as today: coral `partner` on white is
// 2.3:1, so the partner's marks always come with their initial, name or amount (text uses `partnerText`).

export const lightV3 = {
  ink: '#121212',
  onPrimary: '#FFFFFF',
  background: '#EDEDE6',
  surface: '#FFFFFF',
  surface2: '#F1F1EB', // NEW: inactive chips, segmented track, rows inside cards
  surface3: '#E0E0D8', // NEW: back card of a stack
  line: '#ECECE5',
  fieldBorder: '#D9D9D3',
  textStrong2: '#3D3D38', // NEW
  textSecondary: '#55554E',
  textTertiary: '#67675F', // NEW
  tabInactive: '#8E8E86',
  disabled: '#C9C9C1',
  me: '#0E8C7A',
  meAvatar: '#0C8070', // NEW
  meText: '#0A6E60', // NEW
  meTint: '#DDEFEA',
  meTintText: '#0A4F45', // NEW
  partner: '#FF8C6E',
  partnerTint: '#FFE3DA',
  partnerText: '#A3361C',
  positive: '#0F7B6C', // UNCHANGED (D3)
  onPositive: '#FFFFFF', // UNCHANGED (D3)
  positiveText: '#0B6E60', // UNCHANGED (D3)
  positiveTint: '#DDF1EC', // UNCHANGED (D3)
  warning: '#B7791F',
  warningText: '#8A5A00',
  negative: '#A3361C',
  negativeTint: '#FBE4DD',
  danger: '#A3361C',
  onDanger: '#FFFFFF',
  info: '#1A3F94', // UNCHANGED
  infoTint: '#E3E9F8', // UNCHANGED
  neutralTint: '#F1F1EB',
  gold: '#F3C64B', // NEW
  goldTint: '#FFF4D4', // NEW
  goldText: '#6B4700', // NEW
  hero: '#121212',
  onHero: '#FFFFFF',
  heroRaised: '#2A2A28', // NEW: active tab pill, circles and tracks on hero
  heroLine: '#3A3A37',
  onInk: '#CFCFC7',
  onInkMuted: '#9C9C94',
  inkTrack: '#2A2A28',
  positiveOnInk: '#2F9E86', // UNCHANGED (D3)
  warningOnInk: '#B8861A',
  negativeOnInk: '#FF9B80',
  wordmarkGreen: '#3DC4A6',
  wordmarkCoral: '#FF8C6E',
  brandInk: '#121212',
  brandCoral: '#FF8C6E',
  onBrandCoral: '#121212',
  brandLine: '#3A3A37',
  onBrandInk: '#CFCFC7',
  mitiInk: '#1A2238', // NEW: Miti's eyes and mouth, both modes
  scrim: '#121212', // use at 45 % opacity
};

export const darkV3: typeof lightV3 = {
  ink: '#F2F2EE',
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
  tabInactive: '#8E8E86',
  disabled: '#4A4B50',
  me: '#0E8C7A',
  meAvatar: '#0C8070',
  meText: '#4CC9AF',
  meTint: '#16332E',
  meTintText: '#7FD9C4',
  partner: '#FF8C6E',
  partnerTint: '#3A2420',
  partnerText: '#FFB8A6',
  positive: '#13806F',
  onPositive: '#FFFFFF',
  positiveText: '#4CC9AF',
  positiveTint: '#173A33',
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
  positiveOnInk: '#2F9E86',
  warningOnInk: '#B8861A',
  negativeOnInk: '#FF9B80',
  wordmarkGreen: '#3DC4A6',
  wordmarkCoral: '#FF8C6E',
  brandInk: '#121212',
  brandCoral: '#FF8C6E',
  onBrandCoral: '#121212',
  brandLine: '#3A3A37',
  onBrandInk: '#CFCFC7',
  mitiInk: '#1A2238',
  scrim: '#000000',
};

/** Type scale (DESIGN_V3.md §3). `family` depends on decision D6. */
export const typeV3 = {
  heroFigure: { fontSize: 60, lineHeight: 60, fontWeight: '700' },
  largeFigure: { fontSize: 44, lineHeight: 46, fontWeight: '700' },
  mediumFigure: { fontSize: 30, lineHeight: 33, fontWeight: '700' },
  tabTitle: { fontSize: 28, letterSpacing: -0.8, fontWeight: '600' },
  celebration: { fontSize: 30, letterSpacing: -0.9, fontWeight: '700' },
  cardTitleLarge: { fontSize: 22, letterSpacing: -0.4, fontWeight: '700' },
  sheetTitle: { fontSize: 19, fontWeight: '700' },
  screenTitle: { fontSize: 17, fontWeight: '700' },
  button: { fontSize: 16, fontWeight: '700' },
  bodyStrong: { fontSize: 15, fontWeight: '600' },
  body: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  secondary: { fontSize: 13, fontWeight: '500' },
  meta: { fontSize: 12, fontWeight: '500' },
  badge: { fontSize: 11, fontWeight: '700' },
} as const;

export const radiusV3 = { sheet: 26, cardLarge: 26, card: 22, notice: 18, tile: 14, pill: 999 } as const;
export const spaceV3 = { side: 20, cardGap: 10, sectionGap: 18, cardPad: 16, safeTop: 54, header: 52 } as const;
export const motionV3 = {
  press: { scale: 0.96, ms: 140 },
  rise: { dy: 14, ms: 500 },
  pop: { ms: 500 },
  fill: { ms: 1000 },
  stateChange: { ms: 200 },
  toastAutoClose: { ms: 2800 },
  easing: [0.2, 0.8, 0.2, 1] as const,
} as const;
