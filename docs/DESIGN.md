# MitiMiti — Screens and design system

External source of truth: *MitiMiti — UI design* (13 screens + design system "UI kit v1"), with the MitiMiti brand on top (board *Color, tipografía y voz*).

## Screens

The design's 13 numbered screens, plus the auth, legal, export, account and paywall screens added since: 4 tabs, the
rest reached from them. Home is the hub; every screen is at most two taps away.

| # | Screen (UI title) | Route | Reached from | Main actions |
| --- | --- | --- | --- | --- |
| 1 | Welcome — MitiMiti, "Gastos compartidos, cuentas claras y cero discusiones." | `(onboarding)/welcome` | Launch, sign-out | Crear cuenta · Tengo una invitación de mi pareja · Iniciar sesión (link). A phone that signed in before (kept on the device, forgotten by Borrar cuenta) first shows "La última vez entraste con Google" and the same way back as the main button: Continuar con Google / Apple, or Iniciar sesión with the email filled in; Crear cuenta becomes an outline button and the link reads Entrar de otra forma |
| — | Crea tu cuenta (Clerk) | `(onboarding)/sign-up` | Welcome (either button), an invite link | Google · Apple first (most accounts use them), then "o con tu correo": name, email, password, terms and privacy → code by email |
| — | Iniciar sesión — "Hola de nuevo" (Clerk) | `(onboarding)/sign-in` | Welcome "Iniciar sesión", Crea tu cuenta "¿Ya tienes cuenta?" | Google · Apple first, then "o con tu correo": email, password, ¿Olvidaste tu contraseña?; code by email on a new device |
| — | ¿Olvidaste tu contraseña? | `(onboarding)/forgot-password` | Iniciar sesión | Code by email + new password → Guardar y entrar |
| — | Términos y condiciones | `terms` (outside the guards) | Crea tu cuenta, Ajustes › Información legal, Paywall | Read; Escribirnos (email) |
| — | Política de privacidad | `privacy` (outside the guards) | Crea tu cuenta, Ajustes › Información legal, Paywall | Read; Escribirnos (email) |
| 2 | Create account — "Armemos su cuenta" (Paso 1 de 2) | `(onboarding)/setup` | Crear cuenta, after sign-up | Names, currency, usual split → Continuar · Tengo una invitación de mi pareja · Borrar cuenta |
| 3 | Invite partner — "Invita a Ana" (Paso 2 de 2) | `invite` | Setup, Inicio's invite card, Ajustes › Código de pareja | Copiar · Enviar por WhatsApp · Otras apps · Ir a la app; Generar un código nuevo when expired (30 days) |
| 4 | Join with code — "Únete a tu pareja" | `(onboarding)/join` | Tengo una invitación de mi pareja, Setup, an invite link (`mitimiti://join?code=AM482X`, code filled in) | 6-char code, validated as typed → Unirme |
| 5 | Home (Inicio) | `(tabs)/index` | After onboarding | v3 (V3-Inicio / V3-AMano / V3-Gratis / V3-Esperando). Until the partner joins: "Hola, Diego · Tu espacio en pareja", the invite card with Miti a medias ("Ana aún no se ha unido", the code and its date → Enviar el código, or Crear un código nuevo when it expired), Primeros pasos (account · first expense · the partner joins) and Recientes; no balance yet. Then the stack: the coral balance card with Saldar cuentas, or «Están a mano» with Miti feliz, the last payment and Ver el pago (Movimientos); Gastado juntos (the month, D % / M % over a small bar, → Resumen); the month's budget tucked third (→ Presupuestos; v3 puts a goal there once Metas exists). Escanear · Dictar · Exportar as three pills (Premium: on Free each has the crown, says Premium to screen readers and opens the paywall with that benefit first). Últimos movimientos on the hero card ("Pagaste tú · te deben …", the date under the amount), Ver todos, + |
| 6b | Dictar (Premium) | `expense/dictate` (full-screen modal) | Inicio › Dictar pill; the Dictar tab | v3 (V3-Dictar). × · Escribir · Escanear · Dictar. Miti between two little waves (teal and coral bars that ripple while listening, still with reduced motion), a pill "Te escucho", the live transcript in large type, then a card of what was understood (Monto · Pagó with the payer's circle · Categoría · división), a notice when another currency is said, and a round ink stop button "Toca para terminar". Stopping hands the draft to Nuevo gasto (prefilled). Before the first system dialog it explains the mic; denied → calm text, Abrir ajustes. Expo Go / web: says it needs the installed app and offers Escribir |
| 6c | Escanear (Premium) | `expense/scan` (full-screen modal) | Inicio › Escanear pill; the Escanear tab | v3 (V3-Escanear), on the app's colours in both modes. × · Escribir · Escanear · Dictar · flash (a switch, gold while on). The camera in a rounded frame with ink corners and a teal line; under it a card "Encuadra el recibo entero · Mantén el teléfono quieto…" ("Flash encendido" while on) with a dot that turns teal when the camera is ready. Bottom: photos · shutter · write (pencil), and "La foto no se guarda: solo el gasto que confirmes." Consent and camera permission explain first (the Escribir tab is the way out); refused → Abrir ajustes. While reading: "Leyendo el recibo…"; any failure or the daily limit says so and offers Escribir |
| 6d | Revisar gasto | `expense/receipt` (modal) | Escanear, after reading | v3 (V3-Recibo). Back · "Revisar gasto". The ink chip "Miti leyó el recibo · revísalo" and Repetir foto. The paper receipt: shop and date, the lines, TOTAL in large type, a torn edge. Rows that open sheets: Fecha (the receipt's or Hoy; older than 30 days says "Fecha antigua · ¿usar hoy?"), Categoría, Pagó (the payer's circle), División ("Mitad y mitad · $12.400 c/u"). The dark card "Con este gasto, Ana te deberá $…" (`previewBalance` on the live balance). Lines that don't add up → a neutral note, the total counts. Another currency or no total → a note and "Escribir el monto" instead. Editar (outline, opens the form prefilled) · Agregar gasto (primary) → back with the toast "Gasto agregado · Deshacer · Editar" |
| 6 | New / edit expense — "Nuevo gasto" / "Editar gasto" | `expense/new`, `expense/[id]/edit` (modal) | + button; the Escribir tab; Dictar, Escanear › Editar (prefilled through `src/lib/draftStore.ts`); Editar gasto | v3 (V3-Nuevo). New: × · Escribir · Escanear · Dictar; editing: × · "Editar gasto". The amount large and centred with a blinking caret, typed on the app's number pad (`pressAmountKey`; COP's spare key is 000, EUR/USD's the decimal mark; the system keyboard only for the description, and the pad steps aside while it's up). One scrolling row of categories; "Pagó" with the two circles (the payer ringed in ink, the other dimmed); the split as a button that opens «¿Cómo se divide?» (four options, Parte de Diego 30–70 %, Listo); Hoy · Ayer · Anteayer (and the expense's own date) with the balance it leaves on the right ("Ana te deberá $…", `previewBalance`). Guardar gasto ("Escribe el monto" while empty) / Guardar cambios. A new expense ends on «¡Gasto guardado!»: Miti feliz under confetti, "Súper · $12.000 · hoy", the balance, Ver en Inicio · Agregar otro gasto. Left for features: + Crear (custom categories), the repeat button (Gastos fijos), the streak card |
| 7 | Expense detail — "Detalle del gasto" | `expense/[id]` | Any expense row | Editar gasto, Eliminar gasto (confirmation) |
| 8 | Activity (Movimientos) | `(tabs)/activity` | Tab, "Ver todos", Inicio › Historial | Día / Semana / Mes / Rango (segmented); Rango opens the calendar in range mode: tap the first and the last day (an earlier second tap becomes the start), the days between sit on a band, a line says what is picked and how many days, Ver movimientos applies it; the arrows move a range by its own length and stop at today. v3 (V3-Movimientos): search behind the header's magnifier (ring, "Prueba:" suggestions, closing clears it); a 46 px strip of shared spending per day, coral over teal (tap a bar → that day; one image for screen readers, the list is the table); filters; day headings with the day's expense total; rows led by the payer; Ver todo when filters hid everything; calendar, open expense, tap a payment → "¿Deshacer este pago?", + |
| 9 | Settle up (Saldar cuentas) | `settle/index` | Home balance card | v3 (V3-Saldar): dashed arrow between the two, the amount as a hero figure, Todo · La mitad · Otro pills (never more than owed), ¿Cómo se pagó? → Registrar pago |
| 10 | Payment recorded (Pago registrado) | `settle/done` | Settle up | v3 (V3-Pagado): «¡Están a mano!» and the half-and-half bar when they end even, else «Pago registrado». Volver al inicio · Ver movimientos · Deshacer este pago (link → "¿Deshacer este pago?" sheet, then Inicio) |
| 11 | Summary (Resumen) | `(tabs)/summary` | Tab | v3 (V3-Resumen). Header: Exportar (Premium; on Free the paywall) and your avatar. ‹ month › with "10 gastos compartidos · $…" (the current month says "Diciembre · quedan 18 días"). The hero card: Semana / Mes, the range, "Gastado juntos · N gastos", the total, who paid it (dots), a bar per day (coral over teal; one image for screen readers, each bar a tap target) with 1 · 8 · 15 · 22 · last or L–D under it, and ‹ day line › ("13 oct · pagó Diego › $285.000"; the line opens Movimientos on that day). A past month opens on its last day with spending; in Semana the week follows the day. The budget closest to its limit once it reaches 80 % ("Casa llegó al 96 % de su límite", → Presupuestos). En qué se fue (dot, name, %, amount, an ink bar of its share) with a Presupuestos link. Quién puso qué: the who-paid bar, each person's circle, what they paid, "le tocaba …" and the difference as a chip (+ in ink), and the sentence it means. Personal spending on `surface3` → Movimientos. A month with nothing shared: Miti dormido and Volver a <this month> |
| 12 | Budgets (Presupuestos) | `budgets` | Inicio (the budget card of the stack), Resumen | v3 (V3-Presupuestos). "Diciembre · quedan 18 días" under the title. The hero card: a 96 px ring of the month's spending against all the limits (in the status colour) with Miti inside (`budgetMood`: feliz under 50 %, contento, atento from 80 %), the %, "X de Y" and the month's line. Por categoría ("pasos de $50.000"): a dot, the name and "$… este mes", − limit +, the bar and its status. − / + in steps of $50.000 (10 € / US$10), held to repeat. Left for features: Medalla del mes and «¡Todo en verde!» (achievements) |
| 13 | Settings (Ajustes) | `(tabs)/settings` | Tab | v3 (V3-Ajustes). Top card: you (teal ring, «(tú)», email, Editar → Tu perfil), your avatar as a strip that saves on tap, the partner. Tu plan: Free with the three Premium features, Ver Premium and Restaurar compras; Premium on the dark card with «Activo» and Administrar suscripción. Then small section titles over borderless cards: Pareja (División predeterminada 50 / 50 · 60 / 40 · 70 / 30 · Otra with − / +, the teal/coral bar; Código de pareja), Gastos (Exportar movimientos with the crown on Free; Moneda, locked once there is money), App (Apariencia, Idioma), Recordatorios y avisos (Pronto, switches off), Cuenta (Sesión iniciada como …, Cerrar sesión → sheet, Información legal, Borrar cuenta), then the version line |
| 13a | Your profile (Tu perfil) | `profile` | Ajustes › Editar | v3 (V3-Perfil): the big avatar with the edit mark; Tu avatar, four to a row with the initial last (`src/ui/AvatarArt.tsx`, saves on tap); «Así te ve …» with your latest expense; Ustedes (names, save on leaving the field) |
| 13b | Legal information (Información legal) | `legal` | Ajustes › Cuenta | v3 (V3-Legal): Política de privacidad, Términos y condiciones (each with its date), Escribirnos, Borrar mi cuenta y mis datos, then Responsable and the version line |
| — | Exportar movimientos | `export` | Ajustes › Exportar movimientos (Premium) | Periodo (5 presets) · Formato CSV / PDF → Exportar (share sheet) |
| — | Borrar tu cuenta | `delete-account` (outside the guards) | Ajustes › Cuenta, Setup | What is deleted (partner too), Exportar a CSV o PDF, the subscription note on gold with Administrar suscripción → tick → Borrar cuenta (red) · Mejor no, volver; code by email if the sign-in is older than 10 min |
| — | MitiMiti Premium (paywall) | `paywall` (modal, `?from=scan\|dictate\|export`) | Ajustes › Tu plan › Ver Premium, every Premium lock | Ink hero edge to edge (× close and Restaurar compras, Miti, "MitiMiti Premium", "Menos tiempo con las cuentas, más tiempo juntos."; navy, not green: green means payments / settled). Benefits with Inicio's tiles: Escanear recibos · Dictar gastos · Exportar a CSV y PDF (what opened it first). Anual ("Ahorra 44 %" badge on its edge) / Mensual, the billed price largest, no monthly price for the yearly plan; "Una sola suscripción cubre a los dos" and the full trial / renewal terms under the plans. Pinned footer: Continuar con el plan anual / mensual (Probar 7 días gratis with a trial), one short renewal line, Términos · Privacidad. «Ya tienen Premium» on ink with confetti and the three features |

The `+` in the tab bar always opens a new expense. Every routed screen is built; `Todo` in
[src/ui/Screen.tsx](../src/ui/Screen.tsx) remains for marking a future placeholder with the feature section that builds it.

## Brand

Implemented in [src/ui/tokens.ts](../src/ui/tokens.ts) and [src/lib/miti.ts](../src/lib/miti.ts); sources in
[assets/brand](../assets/brand). **v3** (moving in; handoff in [design-v3/](design-v3/), decisions below): near-black
for action, teal for you and coral for your partner (Miti's two halves), settled said in words with Miti feliz.

- **Name:** MitiMiti (formerly "a medias", taken on Google Play). App id `com.mitimiti.app` on Android, `com.ceibastudio.mitimiti` on iOS (`com.mitimiti.app` was taken on Apple), link scheme
  `mitimiti://`. The EAS slug stays `a-medias`, tied to the EAS project id.
- **Logo:** Miti, the two-colour mascot (markup in `src/lib/miti.ts`, drawn by `Miti` in
  [src/ui/Miti.tsx](../src/ui/Miti.tsx) and in the PDF), and the `Wordmark` "MitiMiti" in Fredoka 600: "Miti" in
  green, "Miti" in coral. Miti is decorative (hidden from screen readers); the wordmark carries the name.
- **Brand colours** (`MITI_COLORS` in `src/lib/miti.ts`): Verde Miti `#0E8C7A`, Coral Miti `#FF8C6E`, and
  `#1A2238` (`mitiInk`) only for Miti's eyes and mouth. On dark surfaces the wordmark uses `wordmarkGreen` `#3DC4A6`
  (Verde Miti lifted to read on near-black) and `wordmarkCoral` `#FF8C6E`; on white (the PDF) Verde Miti and Coral
  texto `#E4572E` (`WORDMARK_ON_LIGHT`).
- **Miti's faces** (`MitiFace`): `contento` (default), `feliz` (saved, settled, achievements), `atento` (careful
  confirmations, with a gold star), `dormido` (empty states). Never sad, angry or worried; at most twice per screen.
  `<Miti animated>` gives each face its loop (float, jump, tilt, breathe); off by default and always still with
  Reduce Motion ([src/ui/motion.ts](../src/ui/motion.ts)). Pass `label` when Miti informs ("Miti feliz").
- **App icon:** Miti on Tinta `#1A2238` (`assets/icon.png`; v3 coral `#FF8C6E` from 1.0.2); Android adaptive icon with Tinta background and a monochrome layer
  for themed icons; Google Play icon `assets/store/play-icon-512.png`; favicon for web (development only). All
  rendered from the SVGs by `python scripts/brand-assets.py` (needs Pillow and Google Chrome).
- **Splash:** Miti (`assets/splash-icon.png`) on cream `#EDEDE6` in light mode and `#101113` in dark,
  configured in `app.json` › `expo-splash-screen` (native: reaches phones with the next store build, not OTA). It stays up until fonts and the session are ready, then fades
  (`src/app/_layout.tsx`). Expo Go shows the app icon instead; check it in a development or release build.
- **Welcome** is the brand screen: near-black (`brandInk`) in both modes with a light status bar, Miti (176) and the
  wordmark (44) centred, the slogan in `onBrandInk`, the coral `kind="brand"` button for Crear cuenta (`onBrandCoral` text),
  an outline button for Tengo una invitación de mi pareja, and Iniciar sesión as an underlined link in
  `wordmarkGreen`.
- **PDF export:** Miti and the wordmark in the header and footer, the balance card in `hero` (near-black). Titles and figures use
  the rounded system face (SF Pro Rounded on iPhone), the closest to Fredoka a print engine has.
- **Voice:** "tú" for the person, "ustedes" for the couple; neutral, no blame (see `src/i18n/es.ts`).

## Design system (v3, moving in)

The full v3 system is [design-v3/DESIGN_V3.md](design-v3/DESIGN_V3.md); the order of work is
[design-v3/MIGRATION.md](design-v3/MIGRATION.md) §4. Screens move to it one flow at a time; until a screen is
restyled it keeps its layout and only takes the new colours and type through the tokens.

**Decisions** (MIGRATION.md §1, settled 2026-12-11):

| # | Decision |
| --- | --- |
| D1 | Ink and primary: near-black `#121212`. Navy `#1A2238` survives only as `mitiInk` (Miti's face) |
| D2 | You are teal `#0E8C7A` (Miti's left half); your partner is coral `#FF8C6E` (right half) |
| D3 | Teal means *you*, so it can't mean "settled": settled is said in words («Están a mano») with Miti `feliz` on a neutral card; payment buttons use `ink`. The old `positive*` tokens keep their names but now hold neutral ink (the green was 1.2:1 from teal), so every payment, "te deben" and budget-on-track mark is neutral, with its words |
| D4 | Partner coral `#FF8C6E` in both modes |
| D5 | Background warm cream `#EDEDE6` (dark `#101113`), splash too |
| D6 | Hanken Grotesk 400/500/600/700 for everything; Fredoka 600 only for the wordmark |
| D7 | Pill buttons (radius 28 on 56 h), cards 22, sheets 26, category tiles 14. `radius.control` stays 14 until the shared components step |
| D8 | Tabs stay Inicio · Movimientos · + · Resumen · Ajustes until Metas exists; the header avatar also opens Ajustes |
| D9 | Category colours only on Resumen's charts; rows show categories on neutral tiles |

Colour is never the only cue: always with text.

### Light and dark mode

- The app follows the phone (`userInterfaceStyle: "automatic"` in `app.json`; `expo-system-ui` makes Android honour
  it). **Ajustes › Apariencia** can fix it to Claro or Oscuro on that phone; the choice is stored on the device and
  passed to `Appearance.setColorScheme`, so keyboards and alerts match.
- `tokens.ts` has a light palette and a dark one with the **same token names**, plus dark category colours. Dark is
  a neutral charcoal (background `#101113`, surface `#1C1D21`) with the same teal, coral and gold, deeper tints for
  tiles and notices, and bone white `#F2F2EE` for ink.
- Tokens by job, so each mode can treat them differently: `ink` (text, primary buttons; light in dark mode) with
  `onPrimary` on it; `hero` (balance, Presupuestos' month; near-black in light mode, `#232428` in dark so it still reads
  as a card) with `onHero` / `onInk` / `onInkMuted`; `positive` (fills) vs `positiveText`; `danger` (delete button)
  vs `negative` (text, bars); bars on hero cards `inkTrack` / `positiveOnInk` / `warningOnInk` / `negativeOnInk`;
  Welcome's `brandInk` / `brandCoral` / `onBrandCoral` / `brandLine` / `onBrandInk` (same in both modes); `scrim`.
- Button kinds (`NavButton` in [src/ui/Screen.tsx](../src/ui/Screen.tsx)): `primary` (ink), `secondary`,
  `outline` (on hero surfaces), `payment` (recording payments only; same ink look as primary since v3), `inverse` (white with dark text on hero
  cards, both modes), `danger` (red, deleting only), `brand` (coral, Welcome only).
- [src/ui/__tests__/tokens.test.ts](../src/ui/__tests__/tokens.test.ts) checks every text and mark pair per mode
  against WCAG (4.5:1 text, 3:1 icons and bars), every category icon on its tile, and the wordmark and Welcome
  colours. Known exception from the UI kit: Coral Miti is 2.3:1 on white, so the partner's marks always come with a
  legend and amounts (text uses `partnerText`).
- Screens read colours with `useTheme()` and build styles with `makeStyles()` ([src/ui/theme.tsx](../src/ui/theme.tsx)).

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| Ink | `#121212` | `#F2F2EE` | Text, primary button (`onPrimary` on it) |
| Hero | `#121212` | `#232428` | The one highlighted card per screen, the v3 tab bar; `heroRaised` `#2A2A28` / `#3A3B40` on it |
| Background | `#EDEDE6` | `#101113` | App background |
| Surface / 2 / 3 | `#FFFFFF` / `#F1F1EB` / `#E0E0D8` | `#1C1D21` / `#26272B` / `#2A2B2F` | Cards; inactive chips and tracks; the back card of a stack |
| Line / field border | `#ECECE5` / `#D9D9D3` | `#2C2D31` / `#3A3B40` | Dividers; outlined controls |
| Text strong 2 / secondary / tertiary | `#3D3D38` / `#55554E` / `#67675F` | `#C9C9C1` / `#B0B0A8` / `#A3A39B` | Text buttons; metadata; small labels and placeholders |
| Icon off | `#8E8E86` | `#8E8E86` | Inactive icons, chevrons on cards and hero (never text; on the background use text tertiary) |
| Disabled | `#C9C9C1` | `#4A4B50` | Switch track off |
| You / text / avatar | `#0E8C7A` / `#0A6E60` / `#0C8070` (white letter) | `#0E8C7A` / `#4CC9AF` / `#0C8070` | Your bars, dots, switch on; teal text; your avatar |
| You tint / text | `#DDEFEA` / `#0A4F45` | `#16332E` / `#7FD9C4` | Info notices, recurring expenses |
| Partner (Coral Miti) / bg | `#FF8C6E` / `#FFE3DA` (text `#A3361C`) | `#FF8C6E` / `#3A2420` (text `#FFB8A6`) | Your partner's marks; text on coral is always `#121212` |
| Gold / tint / text | `#F3C64B` / `#FFF4D4` / `#6B4700` | `#F3C64B` / `#3A3220` / `#F3DFA8` | Shields, medals, Miti's star |
| Positive (kept name) | `#121212` (tint `#F1F1EB`) | `#F2F2EE` (tint `#26272B`) | Payments, "te deben", budget on track: neutral, the words say it (D3); new UI uses `ink` / `surface2` |
| Warning | `#B7791F` (text `#8A5A00`) | `#C9922C` (text `#E9B95C`) | Budget from 80 % |
| Negative / danger | `#A3361C` | `#FF9B80` | "Lo debes", over budget, the delete button; never to scold |

Categories (light): Súper `#2E7D5B` · Comida fuera `#B4501F` · Casa `#3E4BA0` · Servicios `#8A6100` ·
Transporte `#22668A` · Salidas `#83347F` · Viajes `#17706F` · Regalos `#A8304F` · Otros `#4D525C`. Dark mode uses
lighter hues on deep tiles (`categoryColors.dark`).

- **Type:** Hanken Grotesk (`font.body` / `bodyMedium` / `bodySemi` / `bodyBold`; `font.display` is Hanken 700 for
  figures and titles); Fredoka 600 only for the wordmark. Sizes per screen still follow `textStyles` until each
  screen moves to the v3 scale (DESIGN_V3.md §3). Figures use tabular numbers.
- **Space & shape:** 4 px scale, 20 px side margins, every touch target ≥ 44 × 44. Radii (`radius`): 14 category
  tile and (for now) button/field, 16 option/notice, 22 card, 26 sheet, 28 chip/FAB/pill.
- **Motion:** [src/ui/motion.ts](../src/ui/motion.ts) holds the presets (press 0.96, rise, pop, fill, state change,
  toast 2.8 s) and `useReduceMotion()`; with Reduce Motion on, nothing moves. Built on React Native `Animated`, so it
  ships over the air.
- **Components:** one primary button per screen. Teal only for you; settled is said in words. Red (`danger`) for
  deleting; the `payment` button kind now looks like `primary` (ink).
- **Shared components (v3)** in `src/ui/`, so restyled screens reuse them instead of drawing their own:
  - `PressScale` ([Press.tsx](../src/ui/Press.tsx)): Pressable that scales to 0.96 while pressed (still with
    Reduce Motion). Under `Link asChild`, pass it a flattened style.
  - `NavButton` ([Screen.tsx](../src/ui/Screen.tsx)): pills, primary 56 / secondary 52 / danger 54; disabled is
    `surface2` with `textTertiary`. `Screen` headers: second level has a 44 px round back button, a centred 17 px
    title and an `action` slot (or a spacer); tabs a 28 px title. The pinned footer has no rule above it.
  - `BottomSheet` ([Sheet.tsx](../src/ui/Sheet.tsx)): scrim at 45 %, top radius 26, grabber, 19 px title, round ×
    (off for confirmations with their own Cancelar), rises in. Used by the date picker, the delete confirmation and
    Escanear's choices (`Sheet` in Capture.tsx wraps it). `onBackground` puts it on the page colour, for sheets of
    white option cards (`Choice`: 64 px, radius 20, the picked one ringed in ink with a filled tick).
  - `AddHeader` ([AddModes.tsx](../src/ui/AddModes.tsx)): × and the Escribir · Escanear · Dictar tabs (36 px pills
    in a 44 px track, the picked one ink) with an optional right button; switching replaces the screen. On Free,
    Escanear and Dictar carry the crown, say Premium and open the paywall.
  - `Chip` (pill, 44 h), `Segmented` (pill track on `surface3`, the picked one a raised `surface` knob with bold ink text), `Callout` (info is the teal tint,
    radius 18), `Stepper` buttons on `surface2` ([Form.tsx](../src/ui/Form.tsx)).
  - `Avatar`: an initial is a teal disc with a white letter for you, a coral disc with an ink letter for your
    partner; characters keep the soft tint.
  - `Switch` ([Switch.tsx](../src/ui/Switch.tsx)): 48 × 28, knob 22, `me` on, `switchOff` off (3:1 both modes),
    role switch, 52 × 44 hit area. `ProgressBar` ([ProgressBar.tsx](../src/ui/ProgressBar.tsx)): `surface2` track,
    segments grow in (`fill`). `Card` ([Card.tsx](../src/ui/Card.tsx)): surface radius 22, or `highlight` (hero, 26).
  - `Crown` ([Crown.tsx](../src/ui/Crown.tsx)): the gold Premium coin (`crownArt`); `PremiumBadge` and Escanear /
    Dictar's pills show the crown coin (their spoken label says Premium).
  - Toast: hero card, radius 18, a × to close, rises in; still 6 s on screen (v3's 2.8 s would shorten error
    messages).
  - `TabBar` ([TabBar.tsx](../src/ui/TabBar.tsx)): a floating `hero` pill, icons only (each tab keeps its spoken
    name), the raised "+" with a ring in the background colour, a fade behind it; hidden while the keyboard is up.
    Tab screens get bottom room from `Screen` (`InTabs`). Ajustes stays a tab until Metas exists (D8).
  - `ProfileButton` ([ProfileButton.tsx](../src/ui/ProfileButton.tsx)): your 44 px avatar at the right of a tab
    header (Inicio, Movimientos, Resumen); opens Ajustes.
  - `ExpenseRow` / `PaymentRow`: the category on a neutral 40 px circle (D9); under the title the v3 line ("Pagaste
    tú · te deben …", "Pagó Ana · le debes …", "Solo tuyo"; `expenseLine` in `src/lib/balance.ts`) in the payer's
    text colour, muted on the hero card; the date under the amount. `onHero` for Últimos movimientos.
    `lead="person"` (Movimientos): the payer's 36 px circle, the line starts with the category and may wrap to two
    lines, only the amount on the right (the day heading has the date), 62 px rows; payments get an ink circle with
    ⇄ and "Pago · Transferencia".
  - `SpendStrip` ([SpendChart.tsx](../src/ui/SpendChart.tsx)): Movimientos' 46 px bars, coral over teal, empty days a
    3 px line; each bar is a press target and they tile the strip.
  - Escanear / Dictar / Exportar on Inicio are 48 px pills ([QuickActions.tsx](../src/ui/QuickActions.tsx)); on Free
    each has the crown coin in a corner and says Premium to screen readers; with Premium the crown goes away.
  - `MitiWaiting` ([Miti.tsx](../src/ui/Miti.tsx)): Miti a medias, your half and a dashed outline for your partner's,
    while the couple isn't complete (Esperando; later Invitar, Unirse, Pareja).
  - `Confetti` ([Confetti.tsx](../src/ui/Confetti.tsx)): 22 papers 8 × 12 in teal, coral and gold fall once over
    2.6–4 s; hidden from screen readers, never takes a touch, not drawn at all with Reduce Motion. On Pago registrado
    when they end up even and on «¡Gasto guardado!»; v3's other big moments (joining, a goal milestone, an achievement) come with
    those features.
  - Amount fields (Nuevo gasto, Saldar) group thousands while typing (`formatAmountInput` in `src/lib/money.ts`:
    12.500 · 1.234,5 € · US$1,234.5); the decimals stay as typed and `parseMoneyInput` reads the same amount.
  - Haptics (`src/ui/haptics.ts`, from 1.0.2): a success pulse when an expense is saved (Nuevo gasto, Editar,
    Escanear) and when a payment is recorded. No taps on the number pad.
  Budgets: green up to 79 %, amber from 80 %, red when over; text always says the state. Premium locks say
  **Premium** in text, never only with an icon ([src/ui/Premium.tsx](../src/ui/Premium.tsx)).
- **Icons:** 24 × 24 canvas, 1.8 px stroke, round caps.
