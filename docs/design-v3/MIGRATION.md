# Moving the live app to v3

How to take the v3 design ([DESIGN_V3.md](DESIGN_V3.md)) into the Expo app without breaking what is live on the
App Store and Google Play. Read this before changing any screen.

## 1. Decisions to make first (v3 vs the current rules)

v3 is a rebrand, not only a restyle. These points contradict `CLAUDE.md` and `docs/DESIGN.md` today; settle each
one, then update those two files in the same change that implements it.

| # | Today (live app) | v3 | Recommendation |
| --- | --- | --- | --- |
| D1 | Ink / primary: Tinta navy `#1A2238` | Near-black `#121212` | Take v3. Keep `#1A2238` only for Miti's face (`mitiInk`) |
| D2 | You = blue `#1F4FB8` | You = teal `#0E8C7A` (Miti's left half) | Take v3: the couple are Miti's two halves |
| D3 | Rule: "Green only for payments / settled" | Teal is a person, so it can't mean "settled" | Settled = Miti `feliz` + text «Están a mano» on a neutral card (as `V3-AMano`); payment buttons use `ink`. Rewrite the rule as "teal only for you; settled is said in words" |
| D4 | Partner coral `#FF7A59` | `#FF8C6E` | Take v3 (`#FF8C6E` is already the live dark value) |
| D5 | Background Niebla `#F3F5F4` (cool) | Cream `#EDEDE6` (warm) | Take v3. Splash background in `app.json` changes too |
| D6 | Type: DM Sans UI + Fredoka 700 for figures and titles | Hanken Grotesk everywhere, Fredoka 600 only for the wordmark | Either works with the layout. Hanken matches the prototype exactly; keeping DM Sans avoids a new font download. Decide and record it |
| D7 | Radii 14 button / 20 card | Pills (button 28) / card 22 | Take v3 |
| D8 | Tabs: Inicio · Movimientos · + · Resumen · Ajustes | Inicio · Movimientos · + · Metas · Resumen; Ajustes from the avatar | Ship the new bar **only when Metas exists**. Until then keep Ajustes as the 4th tab and add the avatar shortcut |
| D9 | Category colours per category | v3 rows show categories on neutral circles; colour only on Resumen bars | Keep `categoryColors` for charts; rows use neutral tiles |

## 2. Token mapping (`src/ui/tokens.ts`)

Keep the **same token names** so screens don't change while the palette does. New names are marked *new*.
A ready-to-paste proposal is in [tokens.v3.ts](tokens.v3.ts); run `tokens.test.ts` and fix any failing pair.

| Token | Light now → v3 | Dark now → v3 |
| --- | --- | --- |
| `ink` | `#1A2238` → `#121212` | `#ECEEF1` → `#F2F2EE` |
| `onPrimary` | `#FFFFFF` → `#FFFFFF` | `#1A2238` → `#121212` |
| `background` | `#F3F5F4` → `#EDEDE6` | `#0E1220` → `#101113` |
| `surface` | `#FFFFFF` → `#FFFFFF` | `#181E30` → `#1C1D21` |
| `surface2` *new* | — → `#F1F1EB` | — → `#26272B` |
| `line` | `#E3E6E8` → `#ECECE5` | `#283049` → `#2C2D31` |
| `fieldBorder` | `#D5D9DD` → `#D9D9D3` | `#3A4360` → `#3A3B40` |
| `textSecondary` | `#5A6275` → `#55554E` | `#A3A9B3` → `#B0B0A8` |
| `tabInactive` | `#6B7079` → `#8E8E86` | `#8C929C` → `#8E8E86` |
| `disabled` | `#9AA0A8` → `#C9C9C1` | `#5F656E` → `#4A4B50` |
| `me` | `#1F4FB8` → `#0E8C7A` | `#86A8F5` → `#0E8C7A` |
| `meTint` | `#DCE5FA` → `#DDEFEA` | `#22304F` → `#16332E` |
| `partner` | `#FF7A59` → `#FF8C6E` | `#FF8C6E` → `#FF8C6E` |
| `partnerTint` | `#FFE3DA` → `#FFE3DA` | `#45261F` → `#3A2420` |
| `partnerText` | `#9E3418` → `#A3361C` | `#FFB8A6` → `#FFB8A6` |
| `hero` | `#1A2238` → `#121212` | `#1F2740` → `#232428` |
| `negative` / `danger` | `#B4232C` → `#A3361C` | `#F07A82` / `#C2303A` → `#FF9B80` |
| `gold`, `goldTint`, `goldText` *new* | — → `#F3C64B`, `#FFF4D4`, `#6B4700` | — → `#F3C64B`, `#3A3220`, `#F3DFA8` |

`positive*`, `warning*`, `info*` and the `*OnInk` bar colours stay until D3 is decided; the budget states (green
< 80 %, amber, red over) keep working with words beside them.

## 3. Screens: prototype → route

| v3 prototype | Route | Status |
| --- | --- | --- |
| `V3-Bienvenida` | `(onboarding)/welcome` | Restyle |
| `V3-Entrar` | `(onboarding)/sign-in`, `sign-up` | Restyle (keep Google/Apple first) |
| `V3-Olvide` | `(onboarding)/forgot-password` | Restyle |
| `V3-Pareja` | `(onboarding)/setup` | Restyle |
| `V3-Invitar` | `invite` | Restyle |
| `V3-Unirse` | `(onboarding)/join` | Restyle |
| `V3-Esperando` | Inicio while the partner hasn't joined | Restyle |
| `V3-Inicio`, `V3-AMano`, `V3-Gratis` | `(tabs)/index` (owes / settled / Free plan) | Restyle + streak chip and bell are new |
| `V3-Movimientos` | `(tabs)/activity` | Restyle |
| `V3-Resumen` | `(tabs)/summary` | Restyle |
| `V3-Presupuestos` | `budgets` | Restyle (+ medal → achievements, new) |
| `V3-Nuevo` | `expense/new`, `expense/[id]/edit` | Restyle + «Repetir» is new (recurring) |
| `V3-Escanear`, `V3-Recibo` | `expense/scan`, `expense/receipt` | Restyle |
| `V3-Dictar` | `expense/dictate` | Restyle |
| `V3-Selector` | category sheet in the form | Restyle |
| `V3-Categoria` | — | **New**: custom category |
| `V3-Detalle` | `expense/[id]` | Restyle + «Entre ustedes» (reactions, notes) is new |
| `V3-Saldar`, `V3-Pagado` | `settle/index`, `settle/done` | Restyle (+ shield copy, new) |
| `V3-Exportar` | `export` | Restyle |
| `V3-Ajustes` | `(tabs)/settings` | Restyle + «Gastos fijos» row is new |
| `V3-Perfil` | `profile` | Restyle |
| `V3-Premium` | `paywall` | Restyle |
| `V3-BorrarCuenta` | `delete-account` | Restyle |
| `V3-Legal`, `V3-Privacidad`, `V3-Terminos` | `privacy`, `terms` | Restyle |
| `V3-Metas` | — | **New** tab |
| `V3-Racha` | — | **New** |
| `V3-Recurrentes` | — | **New** (Premium `recurring`) |
| `V3-Avisos` | — | **New** (in-app activity feed) |
| `V3-Animos` | — | Reference only (Miti's faces) |

Live screens with no v3 board yet: `+not-found`, `sso-callback` (no UI to redesign), Tu plan inside Ajustes.

## 4. Order of work

Each step is one PR, ships on its own (OTA when JS-only), and keeps the app working in both modes.

1. **Foundations.** Decisions D1–D7 recorded in `CLAUDE.md` + `docs/DESIGN.md`; new tokens in `tokens.ts` and
   `tokens.test.ts`; fonts (D6); splash colour; `Miti` gains the `atento` and `dormido` faces and the motion
   presets (with Reduce Motion).
2. **Shared components.** Buttons (pill, kinds), cards, chips, segmented control, switch, sheet, toast, avatar,
   progress bar, crown, header (tab + second level). Pressed scale 0.96 and haptics.
3. **Restyle existing screens**, one flow per PR: Inicio → Nuevo gasto → Detalle → Movimientos → Resumen +
   Presupuestos → Saldar + Pagado → Ajustes + Perfil + Premium → onboarding → legal. No behaviour changes.
4. **New features, one at a time, each with its backend** (Supabase migration + RLS + SQL tests + app):
   1. Gastos fijos — `recurring` Premium flag already exists in `src/lib/plans.ts`. Needs a recurring rule table and
      a scheduled job that creates the expense (with its shares) on the day.
   2. Reacciones y notas en un gasto — a small table per expense; visible to the couple only.
   3. Avisos (in-app feed) — built from `audit_log` / activity, with read state per person.
   4. Racha de pareja, escudos y logros — computed from expenses and payments (like the balance, never stored as
      truth); only the best streak and earned achievements are stored.
   5. Metas — goals and contributions per person; then switch the tab bar (D8).
   6. Crear categoría propia.

Money rules from `CLAUDE.md` still apply to everything new: integers in minor units, the balance is computed,
writes in one SQL function, soft deletes, `audit_log`.
