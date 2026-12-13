# MitiMiti — guide for Claude

Expo app for two people who share a budget: **who owes whom, and how much?** Clerk for sign-in,
Supabase (Postgres + RLS + Realtime) for data. UI copy in Spanish; code, comments and docs in English.

@AGENTS.md

## Current focus

**Phase 6 — Billing** (started early, on request): Premium per couple through the App Store and Google Play
(RevenueCat), entitlements in Supabase, Free keeps the core. Phases 1–3 are built; their acceptance checks (and
Phase 3 polish) are still open, and Phases 4–5 come before anyone is charged. One feature at a time; don't start
work from a later phase unless asked.
**Design v3** (on request, branch `design/v3`): the redesign is moving in, one step at a time
([docs/design-v3/](docs/design-v3/), decisions in [docs/DESIGN.md](docs/DESIGN.md), steps in PLAN.md › Design v3).
Since 2026-12-13 the screens move to v3 parity (PLAN.md › Design v3 › Parity): layout and light behaviour may change to
match the prototype (no backend changes; money, balance and split logic untouched); new features come after, one at a
time.
Phase scope, status and acceptance checks: [docs/PLAN.md](docs/PLAN.md). When a task finishes a check
there, tick it (`- [x]`) in the same change.

## Where to look (read only what the task needs)

| Need | File |
| --- | --- |
| Roadmap, phases, acceptance checks, open questions, billing | [docs/PLAN.md](docs/PLAN.md) |
| Screens, routes, design tokens, typography, components | [docs/DESIGN.md](docs/DESIGN.md) |
| Tech stack, Clerk ↔ Supabase wiring, data model, SQL functions | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Phrase parser behind Dictar (Gasto rápido itself was removed) | [docs/QUICK_ENTRY.md](docs/QUICK_ENTRY.md) |

Section numbers like `§4` in code refer to the external *MitiMiti — Project Plan* (Feature breakdown tab).

## Rules that must never break

- **Money is an integer in minor units** (`bigint` / `number` of cents or pesos), never floats.
  Format and parse only through `src/lib/money.ts`. COP has 0 decimals, EUR/USD 2. Never convert currencies.
- **The balance is never stored.** It is always computed from expenses and payments (`balance_view` in SQL,
  `src/lib/splits.ts` in the app — keep both in sync). When a split leaves an odd unit, the payer keeps it.
- Each expense stores each person's `share_minor` in `expense_shares`, not only the split mode.
- **User ids are Clerk ids (`text`, `user_…`), not `uuid`.** In SQL use `requesting_user_id()`
  (= `auth.jwt()->>'sub'`), never `auth.uid()`. Supabase Auth is not used for sign-in.
- Writes touching an expense and its shares go through one Postgres function (one transaction).
- Deletes are soft (`deleted_at`); every change is written to `audit_log`. The one exception is `delete_account()`
  (Borrar cuenta): the right to erasure removes the couple's rows, audit trail included.
- `spent_on` is a `date`, never a timestamp.
- Exactly two members per couple. No groups, no moving money, no web app (Expo web is for dev only).
- Design: colours come from `useTheme()` and styles from `makeStyles()` (`src/ui/theme.tsx`), never raw hex and
  never a static palette: every screen works in light and dark mode. New colour pairs go in
  `src/ui/__tests__/tokens.test.ts` (WCAG contrast, both modes). One primary button per screen, at most one
  highlighted (`hero`) card. Teal only for you, coral only for your partner; settled is said in words (with Miti
  `feliz`), not with a colour. Red (`danger`) only for delete/over. Colour is never the only cue — always add text
  (and a name or initial for each person). Text on coral is always `#121212`. Touch targets ≥ 44 × 44. Motion
  respects Reduce Motion (`useReduceMotion()` in `src/ui/motion.ts`).
- Neutral, no-blame language in Spanish UI copy.

## Commands

```bash
npx expo start            # dev server (EXPO_PUBLIC_DEV_BYPASS_AUTH=1 in .env = sample data, no Clerk)
npm run db:start          # local Supabase (Docker)
npm run db:reset          # apply supabase/migrations/*
npm run db:types          # regenerate src/lib/database.types.ts
npm run ship:update -- "What changed"   # checks, then OTA update (JS/assets only) to production builds
npm run ship:release      # checks, then EAS workflow: store builds both platforms + iOS submit
```

OTA updates reach only builds of the same app `version` (`runtimeVersion` policy `appVersion`). Native changes
(native libraries, permissions, `app.json` plugins, SDK upgrades) need `ship:release`; bump `version` in `app.json`
when native code changes so old builds never receive incompatible JavaScript.

**Before declaring any task done**, run and make pass:

```bash
npm run typecheck
npx expo lint
npm test                  # Vitest: money, splits, join codes, dates, auth flow, SQL/RLS on PGlite
```

New logic in `src/lib/` gets a test in `src/lib/__tests__/`. New SQL/RLS behaviour gets a case in
`supabase/tests/` (shared PGlite setup in `supabase/tests/db.ts`). Any change to split or balance math, in
`src/lib/splits.ts` or in SQL, must keep `supabase/tests/splits_parity.test.ts` passing. Once a migration has been applied to the hosted Supabase project, never edit it:
add a new file under `supabase/migrations/`.

## Layout

- `src/app/` — Expo Router routes, one file per screen. `(onboarding)` signed-out, `(tabs)` main app
- `src/api/` — calls to Clerk and Supabase
- `src/lib/` — pure logic (money, splits, session, authFlow, joinCode, dates, quickEntry) + tests
- `src/ui/` — tokens (light + dark palettes), theme (`useTheme`, `makeStyles`), motion, Icon, Screen, Miti (four faces) /
  Wordmark, Avatar, form pieces
- `src/i18n/` — UI copy: `es.ts` is the source of truth, `en.ts` and `de.ts` must match it
- `supabase/` — config, migrations, Edge Functions (billing), SQL tests
- `assets/` — icons and splash rendered from `assets/brand` by `python scripts/brand-assets.py`
- Never commit `.env`; add new variables to `.env.example`.
