# MitiMiti v3 — Design system

The v3 redesign: a shared notebook for two, clear balances, no blame, a bit of play. This file is the reference for
implementing v3 in the app and for every screen added later. Values come from the v3 prototype
(`prototype/light`, `prototype/dark`), which is navigable on the design canvas.

- Canvas (prototype, light and dark): https://claude.ai/artifact/BNKMkDCQDAae7zLtjjN8F1
- Same system in Spanish, editable: https://claude.ai/artifact/VWnP7CWSMcy62SYLLtsbAH
- Before implementing, read [MIGRATION.md](MIGRATION.md): v3 changes several rules in `CLAUDE.md` and `docs/DESIGN.md`.

## 1. Principles

1. **Always for two.** Copy speaks to the couple ("Diego y Melanie", "entre ustedes", "su racha"). You are teal,
   your partner is coral, everywhere; that pair never swaps owners.
2. **No blame.** The app never scolds, never shows sad or angry faces, never says someone "didn't". What is missing
   is phrased as what comes next ("Cuando Melanie anote algo, llegan a 7").
3. **Clear before pretty.** The balance is the first thing on Inicio and Saldar. Figures are large, tabular, with
   "€" after the number.
4. **Alive, but calm.** Short animations confirm an action. Big celebrations (confetti) are kept for big moments.
5. **Nothing generic.** Warm cream background, stacked cards, near-black for what matters, an own mascot. No purple
   gradients, no coloured icon tile on every row, no identical card grids.

## 2. Colour

Light and dark use the **same token names**. A new colour only enters when none of these does the job.

### Brand and couple

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `me` (teal) | `#0E8C7A` | `#0E8C7A` | You: avatar, bars, chips; focus ring; switches on |
| `meAvatar` | `#0C8070` | `#0C8070` | Your avatar fill (white letter) |
| `meText` | `#0A6E60` | `#4CC9AF` | Teal text on surfaces ("Se anota el 1 dic") |
| `meTint` / text | `#DDEFEA` / `#0A4F45` | `#16332E` / `#7FD9C4` | Info notices, recurring expenses |
| `partner` (coral) | `#FF8C6E` | `#FF8C6E` | Partner: avatar, bars, balance card, streak flame, unread dot |
| `partnerTint` | `#FFE3DA` | `#3A2420` | Streak chip, Miti halo, reaction outline |
| `partnerText` | `#A3361C` | `#FFB8A6` | Coral-family text on surfaces |
| `coralInk` | `#E4572E` | `#E4572E` | Second "Miti" of the wordmark on light |
| `gold` | `#F3C64B` | `#F3C64B` | Shields, medals, Miti's star |
| `goldGradient` | `#FFF1BF → #F3C64B → #D49A16 → #A8700A` (140°) | same | Premium crown, earned medals |
| `goldTint` / text | `#FFF4D4` / `#6B4700` | `#3A3220` / `#F3DFA8` | Shield counter chip |
| `danger` | `#A3361C` | `#FF9B80` | Delete, "lo debes"; never to scold |

### Neutrals and surfaces

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | `#EDEDE6` | `#101113` | Every screen |
| `surface` | `#FFFFFF` | `#1C1D21` | Cards, secondary buttons, sheets |
| `surface2` | `#F1F1EB` | `#26272B` | Inactive chips, rows inside cards, segmented track |
| `surface3` | `#E0E0D8` | `#2A2B2F` | Back card of a stack (goal card on Inicio) |
| `line` | `#ECECE5` | `#2C2D31` | Row dividers |
| `fieldBorder` | `#D9D9D3` | `#3A3B40` | Dashed and outlined controls |
| `ink` | `#121212` | `#F2F2EE` | Main text, primary button |
| `onPrimary` | `#FFFFFF` | `#121212` | Text and icons on `ink` |
| `hero` | `#121212` | `#232428` | Tab bar, the one highlighted card per screen |
| `onHero` / `onHeroMuted` | `#FFFFFF` / `#CFCFC7` | `#F2F2EE` / `#CFCFC7` | Text on `hero` |
| `heroRaised` | `#2A2A28` | `#3A3B40` | Active tab pill, icon circles and tracks on `hero` |
| `textStrong2` | `#3D3D38` | `#C9C9C1` | Strong secondary text |
| `textSecondary` | `#55554E` | `#B0B0A8` | Subtitles, metadata (lightest grey allowed for 13 px text) |
| `textTertiary` | `#67675F` | `#A3A39B` | Small labels, placeholders |
| `iconOff` | `#8E8E86` | `#8E8E86` | Inactive tab icons, chevrons |
| `disabled` | `#C9C9C1` | `#4A4B50` | Switch track off |
| `mitiInk` | `#1A2238` | `#1A2238` | Miti's eyes and mouth (never changes) |
| `scrim` | `rgba(18,18,18,.45)` | same | Behind sheets |

**Rules.** `ink`/`hero` marks only the most important thing on a screen: the primary button, the tab bar and at
most one highlighted card. Large coral is reserved for the balance card on Inicio. Text on coral is always `ink`
(`#121212`), never white: white on `#FF8C6E` fails contrast.

## 3. Typography

v3 was designed in **Hanken Grotesk** 400/500/600/700 (`@expo-google-fonts/hanken-grotesk`). **Fredoka 600** only
for the wordmark. No other families. (The live app uses DM Sans + Fredoka 700 for figures — see MIGRATION.md §1.)

| Style | Size / line height | Weight | Use |
| --- | --- | --- | --- |
| Hero figure | 56–64 / 1 | 700 | Amount in Nuevo gasto, streak number |
| Large figure | 44 / 1.05 | 700 | Balance on Inicio, amount on Detalle and Saldar |
| Medium figure | 26–34 / 1.1 | 600–700 | Card totals (Gastado juntos, Fijos al mes) |
| Tab title | 28, letter-spacing −0.8 | 600 | Inicio, Movimientos, Metas, Resumen, Ajustes |
| Celebration title | 30, letter-spacing −0.03 em | 700 | "¡Gasto guardado!", "¡Están a mano!" |
| Large card title | 22, letter-spacing −0.4 | 700 | Goal name |
| Screen title | 17 | 700 | Second-level headers (Detalle, Avisos, Gastos fijos) |
| Sheet title | 19 | 700 | "¿Se repite?", "¿Eliminar este gasto?" |
| Strong body | 15 | 600–700 | List rows, secondary buttons, card titles |
| Primary button | 16 | 700 | 56 px black button |
| Body | 14 / 1.4–1.45 | 400–600 | Help text, notices |
| Secondary | 13 | 400–600 | Subtitles, group headers ("Hoy", "Gastos") |
| Meta | 12 | 400–600 | Dates, "Solo tuyo", payer |
| Minimum | 10–11 | 700 | Badges and week labels only, never text that must be read |

**Figures:** tabular numbers, letter-spacing −0.04 em, Spanish format through `src/lib/money.ts` (`1.042,13 €`,
`46 %`). In large figures the "€" may drop to 28 px, weight 500, `textTertiary`.
**Case:** sentence case for titles and buttons. Uppercase only for one-word labels like "GANADO" (10/700).

## 4. Space, radius, elevation, layout

- Phone base 390 × 844. Side margins 20. Spacing scale in steps of 2 px.
- Top safe area 54, header row 52. Screens with the tab bar leave 130–140 px free at the bottom; screens with a
  pinned bottom button 120–150 px.
- Pinned buttons sit 34 px above the bottom edge, stacked 10 px apart, over a fade of 120–130 px from transparent
  `background` to opaque at 45–62 %.
- Between cards 8–10, between sections 16–18 with a 13 px group header above (6–8 below). Card padding 14–18,
  list rows 10–14 vertical.

| Radius | Use |
| --- | --- |
| 26 | Large cards (balance, black totals); bottom sheets (top corners only) |
| 22 | Standard cards, 44 px round buttons, toasts |
| 18–20 | Notices, achievement tiles, notification rows |
| 14–16 | 40 px square category icons, note bubbles |
| height / 2 | Pills: buttons (28 on 56), chips, switches |
| 50 % | Avatars, Miti, badges |

| Elevation | Value | Use |
| --- | --- | --- |
| Card | `0 1px 2px rgba(18,18,18,.04)` | Rows and cards on cream (optional) |
| Floating | `0 12px 30px rgba(18,18,18,.28)` | Toast |
| Sheet | `0 -12px 40px rgba(18,18,18,.18)` | Bottom sheets |
| Add button | ring 5 px in `background` + `0 10px 22px rgba(18,18,18,.28)` | Centre "+" |
| Gold | `inset 0 1px 0 rgba(255,255,255,.7), inset 0 -1px 0 rgba(120,70,0,.35), 0 1px 3px rgba(168,112,10,.45)` | Crown, medals |
| Selected | inset ring 2 px `ink` | Picked option in a sheet |

**Stacked cards** are Inicio's signature: balance on top, "Gastado juntos" tucked 26 px under it, the goal card
22 px under that (z-order 3→1; lower cards pad 34–40 px at the top). Only on Inicio.

## 5. Icons

Stroke icons on a 24 × 24 grid, no fill, round caps and joins — Lucide style (`lucide-react-native` works, or the
existing `src/ui/Icon.tsx`). Stroke 1.8–1.9 at rest, 2–2.2 active or in small buttons, 2.4–2.6 for "+" and "×".
Sizes: 22 tab bar, 18 in 44 px buttons and rows, 16 chevrons, 12–14 next to small text. Colour from text
(`ink`), `iconOff` when inactive; always hidden from screen readers (the button carries the name).

| Concept | Icon |
| --- | --- |
| Inicio | House |
| Movimientos | Bulleted list |
| Metas | Target (three concentric circles) |
| Resumen | Bars on a baseline |
| Racha | Flame |
| Escudo | Shield |
| Gasto fijo | Two looping arrows |
| Saldar / pagos | Two opposite arrows |
| Escanear | Viewfinder corners with a line |
| Dictar | Microphone |
| Exportar | Tray with an up arrow |
| Avisos | Bell (pulsing coral dot when there is news) |

Reactions (👍 ❤️ 😅 🤔) are the only emoji in the app.

## 6. Components

Every touchable is ≥ 44 × 44 and scales to 0.96 while pressed.

| Component | Size | Light | Dark | Notes |
| --- | --- | --- | --- | --- |
| Primary button | 56 h, radius 28, 16/700 | `ink` + white | `#F2F2EE` + `#121212` | One per screen; optional 18 px icon, gap 8 |
| Secondary button | 52 h, radius 26, 15/600 | `surface` + `ink` | same tokens | Under the primary, or alone |
| Danger button | 54 h, radius 27, 16/700 | `danger` + white | `#FF9B80` + `#121212` | Only inside a confirmation sheet |
| Text button | ≥ 44 h, 14/600, underline offset 3 | `textStrong2` | same | "Deshacer este pago" |
| Round button | 44 × 44, radius 22, icon 18 | `surface` | `surface` | Back, edit, help; `hero` for the header's main action |
| Avatar | 44 header, 26–32 rows, 18 badge | you `meAvatar` + white, partner `partner` + `ink` | same | Letter 700. Header avatar opens Ajustes |
| Chip | 40 h (36 dates), radius 20, 14/600 | off `surface`, on `ink` + white | off `surface`, on `#F2F2EE` + `#121212` | Radio inside a radio group |
| Segmented control | 44 h, track `surface2`, active `ink` | — | — | Semana / Mes; Escribir / Escanear / Dictar |
| Switch | track 48 × 28, knob 22 | on `me`, off `disabled` | on `me`, off `#4A4B50` | `accessibilityRole="switch"`, hit area 52 × 44 |
| Card | radius 22, padding 14–18 | `surface` | `surface` | Rows divided by 1 px `line` |
| Highlighted card | radius 22–26, padding 14–16 | `hero` + `onHero` | `hero` + `onHero` | One per screen |
| Notice | radius 18, padding 12–14, icon 18 | `meTint` + `#0A4F45` | `#16332E` + `#7FD9C4` | Explains a consequence, never an error |
| List row | ≥ 52 h, icon 38–40 | — | — | Title 15/600, meta 12–13, amount right (tabular), chevron 16 if it navigates |
| Bottom sheet | top radius 26, padding 10/20/34, grabber 36 × 5 | `surface` or `background` | `surface` | Scrim, closes on outside tap, enters with `rise` |
| Toast | top 56, radius 18, Miti happy 32 | `hero` + white | same | Polite live region, closes after 2.8 s, has a close button |
| Progress bar | 6–8 h, radius 3–4 | track `surface2`, segments `me` + `partner` | track `surface2` | You first, partner second; grows with `fill` |
| Premium crown | 18 | `goldGradient` + crown `#FFFDF5` | same | Free plan only, next to Premium features |
| Count badge | 16–18, 10–11/700 | `ink` + white, 2 px ring in `background` | same | Streak counter |

**Tab bar.** A `hero` pill 64 px high, 20 px from the sides and 30 px from the bottom, with four 48 × 48 tabs:
Inicio, Movimientos, [64 px gap], Metas, Resumen. Active tab: `heroRaised` circle, white icon, stroke 2; others
`iconOff`. The "+" (Agregar gasto) is a 60 px circle centred 48 px above the bottom edge with a 5 px ring in the
background colour. Ajustes is not a tab: the "D" avatar in every tab header opens it.

**Headers.** Tabs: 28 px title left; actions + avatar right. Second-level screens: back left, 17 px title centred,
one action (or a 44 px spacer) right. Inicio: wordmark + "Diego y Melanie" left; streak, bell and avatar right.

## 7. Miti

A circle split by a wavy seam: left half teal (you), right half coral (partner). SVGs in [miti/](miti/).
Anatomy: halves `#0E8C7A` / `#FF8C6E`, white seam, white gloss at 35 % top left, eyes and mouth `#1A2238`, cheeks
`#FFB8A6` (60 %) and `#FFE3DA` (85 %). Colours never change in dark mode.

| Face | Features | Motion | When |
| --- | --- | --- | --- |
| `feliz` | Closed arc eyes, big smile | Jump, 1.4 s | Achievements, saved, settled, confirmation toasts |
| `contento` | Open eyes with shine, smile | Float 3 s, wiggle every 7 s, blink every 4 s | Default: wordmark, cards with data |
| `atento` | Raised brows, eyes glancing side to side, small smile, gold star | Tilt 2.6 s, star twinkle | Careful confirmations (delete, delete account), something to review |
| `dormido` | Closed eyes, "O" mouth, rising "z" | Breathe 3.5 s | Empty states |

Rules: never sad, angry or worried, never blames; at most twice per screen; sizes 32 (toast), 40 (wordmark),
52–64 (cards, sheets), 96–132 (hero: streak, saved, empty). Speech bubble: white, radius 18 18 18 4. Decorative →
hidden from screen readers; informative → image role with a label ("Miti feliz").

## 8. Motion

Under one second, confirming what happened. With Reduce Motion on, everything stops and confetti is not shown
(`AccessibilityInfo.isReduceMotionEnabled` / Reanimated `useReducedMotion`).

| Name | Effect | Duration, curve | Use |
| --- | --- | --- | --- |
| `press` | scale 0.96 | 0.14 s `cubic-bezier(.2,.8,.2,1)` | Every button and link |
| `rise` | up 14 px + fade in | 0.5 s ease-out | Sheets, toasts, rows entering (0.05–0.06 s stagger) |
| `pop` | 0.6 → 1.06 → 1 | 0.5 s `cubic-bezier(.2,.8,.2,1)` | Badges, medals, new figures |
| `inFromSide` | 46 px in from a side | 0.9 s `cubic-bezier(.2,.8,.2,1)` | The two halves joining (couple formed) |
| `fill` | bar grows from 0 | 1 s `cubic-bezier(.2,.9,.3,1)` | Progress and budget bars |
| `pulseRing` | coral ring expanding | 1.6 s loop | Pending: unread dot, current streak week |
| `confetti` | 8 × 12 pieces falling | 2.6–4 s, 18–26 pieces | Big celebrations only |

State changes (chip colour, switch knob) transition in 0.18–0.2 s. Add haptics: light on keypad taps, success on
save and on settle (`expo-haptics`).

## 9. Gamification

One system: the **Racha de pareja** (couple streak) with shields and achievements. New features add to it; they
never get their own counter.

| Piece | Rule | Where |
| --- | --- | --- |
| Couple streak | A week (Mon–Sun) counts when each person logs at least one expense | Flame chip with number on Inicio, Racha screen, card after saving |
| Shield | Earned each time they settle; protects one missed week | Saldar, Pago registrado, gold chip on Racha |
| Best streak | Always kept; a broken streak restarts without losing anything | Racha |
| Achievements | First settle, month on budget, streak 4 and 10, goal halfway, 3 months on budget | Racha (earned gold, pending with progress ring) |
| Goal milestones | Miti celebrates every 25 % | Metas |

Confetti only for: couple joined, expense saved, settled up, goal at 25/50/75/100 %, achievement earned. A
half-done week is drawn as half teal, half dashed coral, pulsing — it shows what is missing without pointing at
anyone. No reminders like "Melanie hasn't logged anything".

## 10. Accessibility (WCAG 2.1 AA, both modes)

- Touch targets ≥ 44 × 44 with ≥ 8 px between targets (chart bars excepted when an equivalent control exists).
- Contrast 4.5:1 text, 3:1 for ≥ 18 px text and icons. Every new pair goes into `src/ui/__tests__/tokens.test.ts`.
- Focus ring 3 px `me` with 2 px offset (keyboard and switch access).
- Roles: radio groups for option sets, switch for toggles, selected state on reactions, dialog for sheets, polite
  live region for toasts, selected state on the active tab.
- Icon-only buttons have a label saying the action and its state ("Se repite cada mes. Cambiar", "Racha de
  pareja: 6 semanas"). Icons and decoration are hidden.
- You and partner are never told apart by colour alone: always initial or name.
- Respect Reduce Motion and Dynamic Type (up to 1.3×); nothing to be read under 12 px; long names and amounts
  truncate, never shrink.

## 11. Voice (Spanish UI)

Like a tidy friend: warm, short, concrete. "Tú" to the person, "ustedes" to the couple.

| Situation | Yes | No |
| --- | --- | --- |
| Balance | «Melanie te debe 44,04 €» | «Deuda pendiente: 44,04 €» |
| Something pending | «Cuando Melanie anote algo, llegan a 7» | «Melanie no ha anotado esta semana» |
| Delete | «El saldo se recalcula y no se puede deshacer.» | «¿Estás seguro?» |
| Confirmation | «Listo. Melanie lo verá en sus avisos.» | «Operación realizada con éxito» |
| Future feature | Label «Pronto» | Buttons that do nothing |

Buttons say verb + object ("Agregar gasto fijo", "Registrar pago de 44,04 €"), with the figure when possible. Use
the live app's words: gasto, saldar, a mano, mitad y mitad, solo tuyo, Premium. No finance jargon.

## 12. Screens

35 light prototypes (`prototype/light/V3-*.dc.html`) and 34 dark (`prototype/dark/V3D-*.dc.html`; "Animos", the
Miti moods board, is light only). Each `.dc.html` is HTML + inline CSS + a small logic class: read it for exact
values, copy and states. Route mapping and what is new: [MIGRATION.md](MIGRATION.md) §3.

## 13. Dark mode

Not a separate design: each light screen has a dark twin built from this token table, then reviewed by eye.
Inverts: background, surfaces, lines, text; the primary action becomes bone white `#F2F2EE` with `#121212` text.
Unchanged: teal, coral, gold, Miti, the scanned receipt (it's paper). Soft tints go dark with lighter text. The tab
bar and highlighted cards go to `#232428` so they don't melt into `#101113`. Colours computed in code (chip states,
bubbles, switches) need their dark pair written by hand — the most common bug is light text on a light fill.

## 14. Checklist for every new screen (light and dark)

- [ ] Only tokens from this file (colour, type, radius, elevation); no raw hex.
- [ ] You teal, partner coral, always with initial or name.
- [ ] One primary button; at most one highlighted card.
- [ ] Figures tabular, formatted through `money.ts`.
- [ ] Every touchable ≥ 44 × 44, with pressed state and focus ring.
- [ ] Full accessibility roles and labels; decoration hidden.
- [ ] Reduce Motion respected.
- [ ] Empty or very sparse screen → Miti with an allowed face.
- [ ] No copy that blames, scolds or compares the two.
- [ ] Any play adds to the couple streak or an achievement.
- [ ] Premium features show the crown on Free and open the paywall.
- [ ] Every button does something; unfinished ones say «Pronto».
- [ ] Dark mode reviewed by eye, including colours computed in code.
- [ ] New colour pairs added to `tokens.test.ts`.
