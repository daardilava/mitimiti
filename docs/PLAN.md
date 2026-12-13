# MitiMiti — Plan

Scope, roadmap and the acceptance checks for each phase. External source of truth: *MitiMiti — Project Plan*.

## Product principles

- **Two people, not a group.** Every screen assumes exactly two members; no group management.
- **Fair, not just 50/50.** Percentage splits (30/70 … 70/30), "all for the other person" and personal expenses are first-class.
- **Fast to log.** A new expense in < 10 s and three taps after the amount.
- **The app records, it never moves money.** Settling up registers a payment made outside the app.
- **No blame.** Neutral language and colours; the balance is a fact, not a debt collector.

**Non-goals for v1:** groups of 3+, bank connections or moving money, investments / savings goals,
a web app (mobile only), converting between currencies.

## Features

| Feature | What it does | Release |
| --- | --- | --- |
| Couple account | Sign in with email + password, Google or Apple via **Clerk**; one shared space with a 6-character invite code and its currency | MVP |
| Log an expense | Amount, description, who paid, category (9), date (today, yesterday, pick) | MVP |
| Flexible splits | Half and half, by percentage, all for the other person, personal | MVP |
| Live balance | "Ana te debe $337.950", computed from every expense and payment, real time for both | MVP |
| Edit and delete | Change any field; delete with confirmation; balance recalculates | MVP |
| History | Grouped by day, search, filters (who paid, payments), month switcher | MVP |
| Settle up | Full or partial payment by transfer, cash or other | MVP |
| Monthly summary | Total shared, by category, who paid, each one's share | MVP |
| Budgets | Monthly limit per category, warning at 80 %, over-limit alert | v1.1 → built early (the alert as a notification stays v1.1) |
| Notifications | "Ana agregó un gasto"; Sunday reminder when a balance is open | v1.1 |
| Default split and currency | Per-couple setting used for every new expense | v1.1 |
| Export (CSV, PDF) | All expenses and payments for a period (this month, last month, last 3 months, this year, all), through the share sheet | v1.1 → built early |
| Premium (store subscription) | One subscription per couple through the App Store / Google Play (RevenueCat): Export, Escanear and Dictar, later recurring expenses and receipt photo; see [Phase 6](#phase-6--billing-current) | Phase 6 |
| Offline logging | Save without signal, sync later | v1.2 |
| Recurring expenses | Rent, internet, subscriptions added each month | v1.2 |
| Scan + Dictate | Escanear a receipt (read by AI) and Dictar an expense, from Inicio › Agregar un gasto; Premium (gate on: Free gets the paywall); see [Scan + Dictate](#scan--dictate-premium) | Built 2026-11-02 (on request) |
| Quick entry | Gasto rápido (one-line screen) and its AI fallback `parse-expense` removed on 2026-11-03; its phrase parser lives on in Dictar. See [QUICK_ENTRY.md](QUICK_ENTRY.md) | Removed (parser kept for Dictar) |
| Receipt photo / widget | Picture on an expense; home-screen balance + quick add | Later |

### Balance rules (the core logic)

- Each expense stores how much belongs to each person (`expense_shares.share_minor`), not only the split mode.
- My balance from one expense = what I paid − my share. Personal expenses have no effect.
- A payment from her to me lowers what she owes by its amount; from me to her does the opposite.
- The balance is **never stored**: it is always the sum of expenses and payments (`balance_view`).
- Amounts are integers in the currency's smallest unit; when a split leaves an odd unit, the payer keeps it.

---

## Roadmap

One feature in focus at a time. A phase is done when lint, typecheck and tests pass and its acceptance
checks are ticked.

| Phase | Scope | Gate |
| --- | --- | --- |
| 1. Auth (Clerk) — built, checks open | Sign-in, session, sign-out, Supabase linked to Clerk, couple create/join behind auth | Both of us can sign in on real phones and land in the same couple |
| 2. Core MVP — built, checks open | Add, edit, delete expenses; live balance on Home; Activity | — |
| 3. Settle + summary — built, polish open | Settle up ✅, monthly summary ✅, split tests ✅, polish | **Balance is right:** all split tests pass ✅ |
| 4. Private beta | TestFlight + Play internal, both of us daily ([iOS release](#ios-release)) | — |
| 5. v1.1 | Budgets, notifications, defaults, CSV | **We trust it:** 2 weeks, 0 corrections |
| **6. Billing (RevenueCat)** ← now, started early | Premium per couple through the stores, entitlements in Supabase | **Fair paywall:** both phones unlock within seconds; no plan changes the balance |
| Design v3 — on request, alongside 6 | The v3 redesign ([design v3](#design-v3)): look first, then new features one at a time | **Same app, new look:** every screen in light and dark, no behaviour change |

When a phase starts, give it a section below with goal, tasks as `- [ ]` and acceptance checks.

### Phase 1 — Auth with Clerk (built; acceptance checks open)

**Goal:** a person opens the app, signs up or in (email + password, Google or Apple), and either creates a couple or joins one
with a code. Signing out returns to Welcome with nothing cached.

**Flow**

```
Welcome ─┬─ "Crear cuenta"                       ─▶ Crea tu cuenta (Clerk) ─▶ Setup (Paso 1) ─▶ Invite (Paso 2) ─▶ Home
         ├─ "Tengo una invitación de mi pareja"  ─▶ Crea tu cuenta (Clerk) ─▶ Join ─────────────────────────▶ Home
         └─ "Iniciar sesión"                     ─▶ Iniciar sesión (Clerk) ─▶ Home, or Setup without a couple
Invite link mitimiti://join?code=AM482X ─▶ Crea tu cuenta (if signed out) ─▶ Join, code filled in
Signed in + already in a couple ─▶ Home directly
Settings ▸ Cerrar sesión ─▶ Clerk signOut ─▶ Welcome (query cache cleared)
```

**What is built** (code done; the live checks below need a Clerk key)

| Piece | Where |
| --- | --- |
| `ClerkProvider` + SecureStore token cache; app refuses to start without a key unless `EXPO_PUBLIC_DEV_BYPASS_AUTH=1` | [src/app/_layout.tsx](../src/app/_layout.tsx) |
| Session store follows Clerk's `useAuth()` (`userId` = Clerk id), then looks up the couple | [src/lib/session.ts](../src/lib/session.ts) |
| Supabase client sends Clerk's session token (`accessToken`); no Supabase Auth | [src/lib/supabase.ts](../src/lib/supabase.ts) |
| Password sign-in (+ code on a new device), sign-up (+ code to verify the email), password reset, Google / Apple via `useSSO`, sign-out | [src/api/auth.ts](../src/api/auth.ts), [src/lib/authFlow.ts](../src/lib/authFlow.ts) |
| Screens: Iniciar sesión, Crea tu cuenta, ¿Olvidaste tu contraseña? | [src/app/(onboarding)/](../src/app/(onboarding)/), [src/ui/Auth.tsx](../src/ui/Auth.tsx) |
| Términos y condiciones (es / en / de, Spanish binding; Colombian law), open signed out and from Ajustes › Información legal | [src/app/terms.tsx](../src/app/terms.tsx), [src/i18n/legal/](../src/i18n/legal/), [src/ui/LegalScreen.tsx](../src/ui/LegalScreen.tsx) |
| Política de privacidad (Ley 1581 de 2012 / Decreto 1377 de 2013; controller in Bucaramanga; Clerk in the US, Supabase in Ireland; deleting an account deletes the couple's space), accepted with the terms at sign-up | [src/app/privacy.tsx](../src/app/privacy.tsx), [src/i18n/legal/](../src/i18n/legal/) |
| Borrar cuenta (Ajustes › Cuenta, and Setup for an account without a couple): confirm a recent sign-in with a code by email, erase the couple's space for both (`delete_account()`), then the Clerk user; the partner lands on Welcome with a notice | [src/app/delete-account.tsx](../src/app/delete-account.tsx), [src/lib/deleteAccount.ts](../src/lib/deleteAccount.ts), [src/api/account.ts](../src/api/account.ts), [supabase/migrations/20261020000000_delete_account.sql](../supabase/migrations/20261020000000_delete_account.sql) |
| Browser comes back to `mitimiti://sso-callback` | [src/app/sso-callback.tsx](../src/app/sso-callback.tsx) |
| User ids are `text` Clerk ids; RLS and RPCs use `requesting_user_id()` = `auth.jwt()->>'sub'` | [supabase/migrations/](../supabase/migrations/) |
| Supabase trusts Clerk (`[auth.third_party.clerk]`, domain from `CLERK_DOMAIN`) | [supabase/config.toml](../supabase/config.toml) |

**Set up Clerk (once)** — then run `npm run clerk:check`, which reads the instance's public settings and
fails on anything the app cannot handle.

1. Create an application at [dashboard.clerk.com](https://dashboard.clerk.com). Copy the **publishable key**
   (`pk_test_…`) into `.env` as `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` and set `EXPO_PUBLIC_DEV_BYPASS_AUTH=0`.
2. **User & authentication › Email:** sign-in with email on, verify at sign-up with **Email verification code**.
   **Password:** "Sign-up with password" **on**. **Name / username / phone:** off or optional (the app keeps
   the name the person types in Crea tu cuenta and prefills "Tu nombre" with it).
3. **SSO connections:** add **Google** (and **Apple**), "Enable for sign-up and sign-in". On a development
   instance Clerk's shared credentials work, so no Google Cloud project is needed until production.
4. **Native applications:** enable the **Native API**. If Clerk rejects the redirect after Google, add
   `mitimiti://sso-callback` (development build) to the mobile SSO redirect allowlist; in Expo Go the redirect
   is `exp://<your-ip>:8081/--/sso-callback`.
5. **Integrations › Supabase:** activate it (adds `role: authenticated` to session tokens) and copy the Clerk
   domain. Put it in `[auth.third_party.clerk] domain` in `supabase/config.toml` (local), and in Supabase ›
   Authentication › Sign In / Providers › Third-party auth › Clerk (hosted).
6. **User & authentication › Restrictions / Account deletion:** "Allow users to delete their accounts" **on**
   (Borrar cuenta calls `user.delete()`). Clerk asks for a sign-in from the last 10 minutes first; the app handles
   that with a code by email (Sessions › Reverification window).

**Proofs that run without Clerk** (`npm test`)

- `src/lib/__tests__/authFlow.test.ts`: right / wrong password, unknown email, new-device code; sign-up sends the
  name and terms, verifies the email, refuses a taken email; password reset signs in and closes other sessions,
  and a rejected new password can be fixed without re-checking the code.
- `supabase/tests/clerk_rls.test.ts`: runs the real migrations on PGlite (in-process Postgres) with Clerk-style
  tokens: signed-out calls are refused, the couple is created for the token's `sub`, the partner joins and gets
  their share, a third user sees no row and cannot write, settle-up and audit carry Clerk ids, join is rate-limited.

**Partner invite (2026-12-04, after the audit):** on the hosted project 16 of 19 couple spaces had no partner, every
one with an expired 7-day code, and Inicio never said the partner was missing. Now Inicio opens with an invite card
until they join (the code and its date → Enviar el código; expired → Crear un código nuevo in one tap), and codes last
30 days ([20261204000000_invite_30_days.sql](../supabase/migrations/20261204000000_invite_30_days.sql), tested in
`supabase/tests/invite_code.test.ts`). Applied to the hosted project on 2026-12-04. Still open: a reminder to the person who
invited (needs push, v1.1), and measuring invite → join (needs analytics).

**Easier sign-in (2026-12-04, after the audit).** Clerk's free plan signs everyone out after 7 days and can't change
it (Pro). Welcome now remembers on the phone how it last signed in (`src/lib/lastSignIn.ts`, AsyncStorage, forgotten
by Borrar cuenta) and offers that way back as the main button. Crea tu cuenta and Iniciar sesión show Google and
Apple first: 17 of 22 accounts were made with them. Open: on 2026-12-04 no account had been created since 21 Nov,
though the store apps went live on 26 Nov (16 new installs) — a first sign-up on the store builds still needs checking.

**Security pass (2026-12-04, after the audit):**
[20261204020000_security_hardening.sql](../supabase/migrations/20261204020000_security_hardening.sql) closes
`claim_ai_call` (no caller since parse-expense was removed), fixes the `search_path` of `requesting_user_id`,
`enforce_two_members` and `new_join_code` (Supabase advisor), and makes `record_settlement` refuse a `paid_on` more
than a day from the server's date (the app shows "La fecha de tu teléfono no es la de hoy…"). Tested in
`supabase/tests/security_hardening.test.ts`. **Needs `npx supabase db push`.** Left as is, on purpose: the advisor's
"RLS enabled, no policy" (ai_usage, billing_events, join_attempts, receipt_scans are reached only through security
definer functions) and "signed-in users can execute security definer functions" (those are the app's RPCs).

**Acceptance checks** (live, need the Clerk key)

- [ ] `npm run clerk:check` passes.
- [ ] Web (`npx expo start --web`): Crea tu cuenta (code by email), Iniciar sesión, ¿Olvidaste tu contraseña? and Google all reach Setup.
- [ ] Android / iOS development build: Google returns to the app signed in; Apple on iOS.
- [ ] Session survives an app restart (token in SecureStore).
- [ ] New user → Setup → Invite shows a 6-character code; partner joins with it and sees the same couple.
- [ ] A signed-in user already in a couple opens straight to Home.
- [ ] Sign-out returns to Welcome and no data from the previous couple is visible.
- [ ] Borrar cuenta (hosted, after `npx supabase db push`): with an old session it asks for the email code; then
  both the Clerk user and the couple's rows are gone, and the deleting phone shows "Tu cuenta se borró" on Welcome.
- [ ] The partner's phone, on its next refresh, returns to Welcome with "Tu pareja borró su cuenta…" and can start
  a new couple.

### Phase 2 — Core MVP (built; acceptance checks open)

**Goal:** both of us log every shared expense and always see the same, correct balance, updated live.

**Tasks**

- [x] Add, edit, delete an expense (form, detail, `upsert_expense` / `delete_expense`) — built before this phase.
- [x] **Live balance on Home (§5)** — [src/app/(tabs)/index.tsx](../src/app/(tabs)/index.tsx)
  - Balance card from `balance_view` ([src/api/balance.ts](../src/api/balance.ts)): "Ana te debe $337.950", what it
    considers ("9 gastos compartidos y 1 pago registrado"), Saldar cuentas when not zero.
  - "Gastado juntos en octubre": shared expenses of the month by who paid, blue / coral bar.
  - Recientes: last 4 expenses ([src/ui/ExpenseRow.tsx](../src/ui/ExpenseRow.tsx)), "Ver todos", empty state.
  - Live: Realtime on `expenses` and `settlements` + refetch on app focus ([src/api/live.ts](../src/api/live.ts)).
  - Before the partner joins: their name is the one typed in Setup, and they cannot be picked as payer.
  - Wording and month math in [src/lib/balance.ts](../src/lib/balance.ts); its tests reproduce the design's sample
    month ($3.821.900 · Diego $2.812.900 · Ana $1.009.000 · Ana te debe $337.950).
  - Budget bar: placeholder until v1.1.
- [x] **Activity (§6, Movimientos)** — [src/app/(tabs)/activity.tsx](../src/app/(tabs)/activity.tsx)
  - Month switcher with "11 movimientos · $3.941.900 en gastos" (all of the month, personal included; filters
    don't change it). No months after the current one.
  - Search by description or category, ignoring case and accents ("super" finds Súper).
  - Filters: Todo · Pagó (tú) · Pagó (tu pareja) · Pagos entre ustedes. Payments only show under Todo and Pagos.
  - Days newest first ("Hoy", "Ayer", "Lunes 12 de octubre"), expenses (`ExpenseRow`, opens the detail) and
    payments (`PaymentRow`: "Ana le pagó a Diego · Transferencia · 3 oct", green "Pago").
  - Empty states: an empty month, and nothing matching the search or filter.
  - Logic in [src/lib/activity.ts](../src/lib/activity.ts); its tests reproduce the design's October (screen 08).
  - **Día · Semana · Mes** switch: the arrows step one day, week (Mon–Sun) or month; never into the future.
  - **Chart** ([src/ui/SpendChart.tsx](../src/ui/SpendChart.tsx)): shared spending per day stacked by who paid
    (blue / coral), totals in the legend, tap or drag to read one day. Día shows the who-paid bar instead of a
    one-column chart. Built with the dataviz rules (≤ 24 px columns, 2 px gaps, round ticks, legend with values
    because coral is under 3:1 on white; the list below is the table view). Checked in screenshots at 390 px.

**Acceptance checks**

- [ ] Home shows the same balance on both phones, and it matches the sum of expenses and payments.
- [ ] One phone adds, edits or deletes an expense → the other phone's Home updates within seconds, without reloading.
- [ ] "Gastado juntos" counts only this month's shared expenses (not personal ones), split by who paid.
- [ ] Before the partner joins: Home shows the invited name, and only you can be picked as payer.
- [ ] Activity lists every expense and payment of the day / week / month by day, with search and filters, and
  its chart adds up to the legend totals.

### Phase 3 — Settle + summary (built; polish and acceptance checks open)

**Goal:** settling up is a habit (≥ 1 per month) and the month can be reviewed at a glance; the balance is right.

**Tasks**

- [x] **Settle up (§4, screens 09 + 10)** — [src/app/settle/index.tsx](../src/app/settle/index.tsx),
  [src/app/settle/done.tsx](../src/app/settle/done.tsx)
  - "Ana le paga a Diego. Pendiente: $337.950" from the live balance; whoever owes pays the other, and either of
    them can record it. Amount prefilled with everything owed; *Todo* / *La mitad* chips; never more than what is
    owed (checked in the app and again by `record_settlement`). Transferencia / Efectivo / Otro.
  - "Esto solo registra el pago en la app. No mueve dinero entre sus cuentas." Green button (payments only).
  - Pago registrado: "Ana le pagó $168.975 a Diego en efectivo." and the new balance; Volver al inicio /
    Ver movimientos. Home and Movimientos update (and the partner's phone, through Realtime).
  - Before the partner joins: explained, and the button stays off.
  - Logic in [src/lib/settle.ts](../src/lib/settle.ts) with tests; SQL tests: too much, even, the creditor recording.
    Checked in screenshots at 390 px.
  - **Undo and date (2026-12-04, after the audit).** A payment recorded by mistake can be undone: *Deshacer este
    pago* on Pago registrado, or tap the payment in Historial → "¿Deshacer este pago?". `delete_settlement`
    ([20261204010000_delete_settlement.sql](../supabase/migrations/20261204010000_delete_settlement.sql)) soft-deletes
    it under the same lock as `record_settlement`; audit_log keeps who did it. The app now sends `p_paid_on` (the
    phone's date): the database runs on UTC, so an evening payment in Colombia was dated the next day.
    **Needs `npx supabase db push`.**
- [x] **Monthly summary (§6, screen 11)** — [src/app/(tabs)/summary.tsx](../src/app/(tabs)/summary.tsx)
  - Month switcher (shared with Movimientos: [src/ui/PeriodNav.tsx](../src/ui/PeriodNav.tsx)); never past this month.
  - Gastos compartidos (total, count); Por categoría, largest first, % of the month and a bar relative to the
    largest; Quién pagó (Diego 74 % · Ana 26 %); Lo que le tocaba a cada uno, from each expense's split, with
    "Este mes, Diego puso $637.950 más que su parte"; Gastos personales (not in the balance); Ver presupuestos.
  - Computed in the app from the expenses already loaded (same split rule as `write_shares()`), so it updates
    live with Home and Movimientos.
  - Logic in [src/lib/summary.ts](../src/lib/summary.ts); its tests reproduce the design's October (63 / 13 / 9 /
    7 / 6 / 1 / 1 %, 74 / 26 %) and check paid − share − payments equals Home's balance. Checked in screenshots.
- [x] **Split tests for every mode — gate *Balance is right*: passing.**
  [supabase/tests/splits_parity.test.ts](../supabase/tests/splits_parity.test.ts) runs ~550 seeded expenses through
  the real RPCs and checks after every step that `expense_shares` = `splitShares` and `balance_view` =
  `netBalance` to the unit, for both people: half, every percentage 1–99, all for the other person, personal;
  1-unit, odd, round, cents and trillion-sized amounts; before and after the partner joins (backfill); edits of
  any field; deletes; partial and full payments by either; and Resumen vs the `monthly_summary` view. A planted
  rounding bug (`ceil` instead of `floor`) fails 8 of its 11 tests, so it does catch drift.
  - Found and fixed on the way: two phones recording a payment at the same moment could both pass the
    "not more than owed" check. [20261018000000_settle_lock.sql](../supabase/migrations/20261018000000_settle_lock.sql)
    locks the couple's row in `record_settlement`. **Needs `npx supabase db push`** on the hosted project.
- [x] **Ajustes (§7, screen 13)** — [src/app/(tabs)/settings.tsx](../src/app/(tabs)/settings.tsx)
  - Names: mine always; the partner's only until they join (then it is theirs to change). Saved on leaving the field.
  - Couple code with copy, and Compartir / Generar uno nuevo through Invite; "Ana ya se unió" once both are in.
  - División predeterminada (Mitad y mitad / Proporcional with my share 30–70 %). New expenses now start from it
    (it was a hard-coded 60 % in the form). This pulls the v1.1 "Default split and currency" setting forward.
  - Moneda: can change only while there are no expenses or payments, since amounts are never converted.
  - Recordatorios y avisos: shown as **Pronto** (v1.1: they need push tokens and a scheduled Edge Function), not
    as switches that do nothing. Exportar movimientos started the same way and is now built (Premium).
  - Cerrar sesión asks once more and shows which account is signed in.
  - **Security fix:** the RLS policies "update own member row" and "members update household" let a member move
    their row into another couple without a code (and past the two-member limit) or change the currency after
    expenses exist. [20261018010000_couple_settings.sql](../supabase/migrations/20261018010000_couple_settings.sql)
    drops them; Ajustes writes only through `update_couple_settings()`, which validates each field.
    [supabase/tests/couple_settings.test.ts](../supabase/tests/couple_settings.test.ts) covers it (and fails with the
    old policies). **Needs `npx supabase db push`.**
- [x] **Presupuestos (screen 12), pulled forward from v1.1** — [src/app/budgets.tsx](../src/app/budgets.tsx)
  - Month card: "Octubre · quedan 13 días", "$3.821.900 de $5.300.000", bar, "Les quedan $1.478.100 este mes".
  - Every category: "$481.000 de $1.200.000", − / + by $50.000 (10 € / US$10 in EUR / USD), holding repeats; saved
    600 ms after the last change (one write), optimistically. Quedan (green, < 80 %) · Ojo: quedan (amber, from
    80 %) · Llegaron al límite · Se pasaron por (red). The text always says the state. Sin límite when 0.
  - A limit holds for the following months until changed (one row per change; past months keep theirs).
  - Home: "Presupuesto del mes 72 % ›" card, replacing the placeholder. Live on the partner's phone (Realtime).
  - Logic in [src/lib/budgets.ts](../src/lib/budgets.ts); tests reproduce the design's month (72 %, every
    category's line). [supabase/tests/budgets.test.ts](../supabase/tests/budgets.test.ts): either member writes,
    nobody else reads or writes, rows can't move to another couple, no negative limits. No migration needed.
  - Colours on the dark card are new tokens validated with the dataviz script. Note: the UI kit's green
    `#0F7B6C` is just under the script's chroma floor (reads slightly grey); kept, since it always comes with text.
  - Not here yet: the over-limit *alert* as a notification (needs push, v1.1 Notifications).
- [x] **Dark mode, whole app** — follows the phone, or Ajustes › Apariencia (Automático / Claro / Oscuro). Dark
  palette with contrast tests in both modes; every screen moved to `useTheme()` / `makeStyles()`; navigation,
  status bar and the native root background follow. Checked in screenshots of all main screens in both modes.
  Needs a new development build (adds `expo-system-ui`, a native module) to follow the system on Android.
- [x] **División predeterminada: presets and a typed share** — Ajustes offers Mitad y mitad, 70/30 · 60/40 ·
  40/60 · 30/70 (read as "Tú / Ana") and Otra: any whole share typed by hand, with a live "Tú 65 % · Ana 35 %"
  preview. The range is now 1–99 %, like one expense's split
  ([20261018020000_default_pct_range.sql](../supabase/migrations/20261018020000_default_pct_range.sql) only widens
  that check in `update_couple_settings`). New expenses start from it, and the form adds a chip for any value that
  isn't one of its five. Setup (*Armemos su cuenta*) still offers 30–70 % in steps of 5. **Needs `npx supabase db push`.**
- [x] **MitiMiti brand** (2026-10-23) — the app is renamed MitiMiti everywhere people see it (app name, Welcome,
  invite message, legal texts, PDF and export file names); app id `com.mitimiti.app`, scheme `mitimiti://`. Miti is
  the logo, app icon, splash and favicon; Welcome is the Tinta brand screen; the palette moves to Tinta / Niebla /
  Coral Miti and titles to Fredoka. Details: [DESIGN.md › Brand](DESIGN.md#brand).
- [ ] Polish.

**Acceptance checks**

- [ ] Recording a full payment leaves both phones at "Están a mano"; a partial one leaves the rest pending.
- [ ] Neither phone can record more than what is owed, even if both try at once.
- [ ] The payment shows in Movimientos under Todo and Pagos entre ustedes, on both phones.
- [ ] Resumen shows the same totals on both phones, and its categories add up to Gastos compartidos.
- [ ] Ajustes: renaming myself shows on the partner's phone; the proportional default is each one's own share.
- [ ] Presupuestos: a limit changed on one phone shows on the other; next month starts with the same limits.

### Phase 6 — Billing (current)

Started 2026-10-23, ahead of Phases 4–5, on request.

**Goal:** a couple buys Premium once, in the App Store or Google Play, and both phones unlock within seconds.
Free keeps the whole core, and no plan ever changes the balance.

**Decisions**

- **Store billing through RevenueCat**; Clerk stays for identity only. Clerk Billing is ruled out: its checkout is
  web-only, it is Stripe-only, and it has no Apple In-App Purchase or Google Play Billing, while the app is mobile-only.
- **One subscription per couple** (household), not per person. Either member can buy it; both get Premium. If the
  payer deletes their account, the couple is deleted anyway (`delete_account()` cascades).
- **RevenueCat `app_user_id` = the Clerk user id** (`text`, `user_…`). RevenueCat anonymous ids never decide an
  entitlement.
- **Supabase is the source of truth** for entitlements: a RevenueCat webhook (Edge Function, service role) writes
  the couple's `subscriptions` row; the app reads it through the `my_plan()` RPC and never writes it.
- **Plans: Free and Premium.** Prices live in the stores, not in code: 2,99 €/month, 19,99 €/year, a 7-day free
  trial on the yearly plan, regional prices for COP and USD.
- **Free, forever:** unlimited expenses, every split mode, the live balance, settle up, Movimientos and Resumen of
  every month, and Presupuestos (made free on 2026-10-30; until then the full history and Presupuestos were
  Premium). **Premium:** Export CSV/PDF, Escanear and Dictar, and
  later Recurring expenses and Receipt photo.
- **Data is never deleted, and never hidden from the balance**, on Free: only screens are limited. Limits live in
  the app's queries and screens (`src/lib/plans.ts`), never in RLS: `balance_view` and `monthly_summary` are
  `security_invoker`, so hiding rows would change the balance.
- **Store rules** (checked 2026-10-23, [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
  3.1, [Play Payments policy](https://support.google.com/googleplay/android-developer/answer/9858738)):
  - In-app purchase for the subscription, and a way to restore purchases (Apple 3.1.1).
  - No second subscription to the same thing (Apple 3.1.2(b)): **once the couple is Premium, the partner's paywall
    says so and offers no purchase.**
  - Say clearly what Premium gives before asking to subscribe (Apple 3.1.2(c)).
  - A purchase on one platform may unlock the other, because the same subscription is sold in both stores
    (Apple 3.1.3(b)).
  - Play billing for digital subscriptions; no links to other payment methods (Play Payments policy, sections 2 and 4).
  - Neither store describes one subscription for two people, so the review notes explain the couple model.
- **Prerequisites to buy for real:** Apple Developer Program (paid) for iOS, and a Google Play Console account with
  the app on a testing track for Android. Until then, everything runs against a fake purchases module.
- **Don't charge anyone before Phase 4:** we use the app daily for a few weeks first. Charging for an app with a
  balance error ruins the reviews.

**Tasks**

- [x] **DB:** [20261023143931_household_subscription.sql](../supabase/migrations/20261023143931_household_subscription.sql)
  - `subscriptions`: one row per couple. Members read their own; only the service role writes (no write policies,
    and the client grants are revoked).
  - `billing_events`: closed to every client. It makes the webhook idempotent and keeps events that arrive before a
    couple exists.
  - `household_is_premium()`: service side only. `my_plan()`: the signed-in person's plan.
  - `subscriptions` is in Realtime. `delete_account()` also erases the caller's billing events.
  - [supabase/tests/billing.test.ts](../supabase/tests/billing.test.ts). **Needs `npx supabase db push`.**
- [x] **Webhook:** [supabase/functions/revenuecat-webhook](../supabase/functions/revenuecat-webhook/index.ts)
  - Checks the Authorization header (constant time), validates the body with Zod, and answers RevenueCat's way:
    only an exact 200 counts as delivered, and 500 asks for a retry.
  - The pure part, [_shared/billing.ts](../supabase/functions/_shared/billing.ts), maps every event type (including
    REFUND_REVERSED, TEMPORARY_ENTITLEMENT_GRANT and SUBSCRIPTION_PAUSED). It also covers the billing grace period,
    PROMOTIONAL/PREPAID → NORMAL, the Clerk id (anonymous ids never decide), and TRANSFER.
  - [20261023144510_apply_billing_event.sql](../supabase/migrations/20261023144510_apply_billing_event.sql) applies
    one event in one transaction, locked per couple: idempotent, stale events skipped, buyers without a couple kept
    for later, and TRANSFER moving the row (it carries no dates of its own).
  - [supabase/tests/billing_webhook.test.ts](../supabase/tests/billing_webhook.test.ts). Deploy: README ›
    *Deploy the billing webhook*. **Needs `npx supabase db push`.**
  - The two cases an event can't settle alone are closed by billing-sync (SDK task, below).
- [x] **SDK + entitlement hook**
  - `react-native-purchases`, in [src/api/purchases.ts](../src/api/purchases.ts). It is native code, so it **needs a
    new development build**; Expo Go only runs it in RevenueCat's Preview API Mode. The keys are
    `EXPO_PUBLIC_REVENUECAT_IOS_KEY` and `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`.
  - RevenueCat follows the session (logIn with the Clerk id, logOut when it ends, whatever ends it). With dev bypass
    and on web a fake answers instead: buying turns the sample couple Premium (`setSamplePlan()`).
  - [src/api/plan.ts](../src/api/plan.ts): `usePlan()` over `my_plan()`, refreshed by Realtime on `subscriptions`,
    the SDK's listener and app focus. Purchase → server sync → [src/lib/activation.ts](../src/lib/activation.ts)
    checks for about 20 s (*Activando Premium…*).
  - [src/lib/plans.ts](../src/lib/plans.ts) is the single place that says what Free allows (`canUseFeature`); [src/lib/offerings.ts](../src/lib/offerings.ts) holds the store's offer in
    the app's shape.
  - **billing-sync** closes the two gaps left by the webhook:
    [supabase/functions/billing-sync](../supabase/functions/billing-sync/index.ts) reads the caller's state from
    RevenueCat's REST API, and
    [20261023145729_sync_subscription.sql](../supabase/migrations/20261023145729_sync_subscription.sql) writes it.
    The app calls it after creating or joining a couple, a purchase and Restaurar compras, so a purchase made before
    having a couple and a restore on a new account both reach the couple. It never expires the partner's Premium.
    Tests: [supabase/tests/billing_sync.test.ts](../supabase/tests/billing_sync.test.ts). **Needs
    `npx supabase db push`** and the README deploy steps.
- [x] **Paywall:** [src/app/paywall.tsx](../src/app/paywall.tsx), a modal (`?from=export|aiEntry` puts that benefit
  first, highlighted; an old `history` or `budgets` link shows the default order).
  - Prices come from the store offering. Yearly is selected by default, with *Ahorra 44 %* and *7 días gratis*.
  - The billed amount is the largest price (Apple), and the yearly plan is never shown as a monthly price (Google).
  - The trial terms give the date of the first charge. Then the renewal and how to cancel in the store, *Lo esencial
    de MitiMiti es gratis para siempre* (Google: whether a subscription is needed), Términos, Privacidad, Restaurar
    compras, and a visible close button.
  - States: loading, failed, unavailable (no store key), purchasing, *Activando Premium…*, done (what opened), still
    pending, cancelled (no message), and Premium already: *Ana ya activó Premium*, with no purchase offered.
  - Helpers in [src/lib/paywall.ts](../src/lib/paywall.ts), with tests. Checked at 390 px, light and dark, on web
    with the fake purchases.
- [x] **Gating:** only through `canUseFeature` ([src/lib/plans.ts](../src/lib/plans.ts)); `usePlan().gate` is
  Premium while the plan loads, so a paying couple never sees a lock flash.
  - Movimientos, Resumen and Presupuestos have no lock: every month and the limits are free (since 2026-10-30).
  - Exportar in Ajustes and Inicio's Exportar shortcut both say **Premium** (in text, or a crown with its
    spoken label and a legend line) and open the paywall. Exportar is locked too if reached another way
    ([src/ui/Premium.tsx](../src/ui/Premium.tsx)).
  - The balance, settle up and *Gastado juntos* ignore the plan: checked identical on Free and Premium.
  - With dev bypass, *Plan de prueba* in Ajustes switches Free / Premium. Checked at 390 px, light and dark.
- [x] **Ajustes plan card:** *Tu plan* in [Ajustes](../src/app/(tabs)/settings.tsx).
  - Free: *Gratis* and *Ver Premium*. Premium: *Premium para los dos*, who pays, *Se renueva / Termina / Prueba
    gratis hasta el …* (with the year), and a neutral billing-issue warning with *Revisar el pago*.
  - *Administrar suscripción* is for the payer only. It opens RevenueCat's managementURL, the store it was bought
    in, or the store's own page. The partner sees *Lo administra Ana desde su tienda*. Restaurar compras is for both.
  - Borrar cuenta: the payer reads that deleting does not cancel the subscription (billing continues through the
    store; cancel it there first, as Apple asks), with *Administrar suscripción* right there. The partner reads that
    the payer keeps Premium.
  - `planLine()` and `deletionNotice()` in [src/lib/plans.ts](../src/lib/plans.ts), tested.
- [x] **Privacy Policy and Terms** (es binding, en/de; effective 23 Oct 2026)
  - Términos §6 *Precio*: Free and Premium; one subscription per couple, so no second purchase. The store handles
    purchase, billing, renewal, cancellation and refunds. Auto-renewal and cancelling 24 h before. A trial turns
    paid at its end. Deleting the account doesn't cancel the subscription. Free deletes nothing and never changes
    the balance. Price changes are announced.
  - Privacidad §2, §3, §5 and §8: what we receive through RevenueCat (never card data) and what for; RevenueCat as
    a provider (United States); Apple and Google as controllers of their stores; billing events deleted with the
    account. **To review by the owner before launch.**
- [x] **Store setup runbook:** [docs/BILLING.md](BILLING.md), checked against the official docs on 2026-10-23. It
  covers accounts and agreements, the products, RevenueCat (entitlement `premium`, offering `default`, webhook, store
  notifications), testing, and the release checklist. It starts with RevenueCat's **Test Store**, so the whole flow
  can be tested before any store account. Three steps are marked to re-check: Google's closed-test rule for personal
  accounts, Play service credentials, and App Store server notifications.
- [ ] **QA**
  - [x] Review of the whole flow for bugs and security holes (2026-10-23). Fixed in
    [20261023190000_billing_two_payers.sql](../supabase/migrations/20261023190000_billing_two_payers.sql): when both
    partners pay, one person's events (their expiry above all) no longer overwrite the other's live subscription; the
    longer one is kept (`billing_replaces()`). TRANSFER now moves only the row the old account pays for (it could take
    the partner's), and brings its status and dates to a couple that already had a row. In the app, buying, restoring
    and reading the customer wait for RevenueCat's logIn / logOut, and `usePlanSync()` asks billing-sync once per session
    when the store says Premium and Supabase says Free. Checked and kept: sandbox events count (App Review buys in
    sandbox on the production app), and billing-sync is not rate-limited (only the caller's own state is written).
  - [x] `npx expo-doctor` passes (expo, expo-router, expo-sharing moved to the SDK's patch versions).
  - [x] The partner who isn't paying deletes their account: the couple and its `subscriptions` row are erased, and
    billing-sync links the payer's running subscription again in their next couple (`billing_sync.test.ts`).
  - [ ] The manual test script in [BILLING.md › What to try](BILLING.md#what-to-try-and-what-to-expect), on two real
    phones in sandbox (needs a development build and the store accounts).

**Acceptance checks**

- [ ] Buying yearly with the trial on phone A turns both phones Premium within seconds.
- [ ] While the couple is Premium, the partner's phone offers no second purchase.
- [ ] Cancelling keeps Premium until it expires; at expiry the couple is Free, with every expense still there
  and the balance unchanged.
- [ ] Restaurar compras on a reinstalled app brings Premium back.
- [ ] Bought on Android, Premium also shows on the partner's iPhone.
- [ ] A billing issue shows the warning in Ajustes, and Premium stays until the store's grace period ends.
- [ ] Deleting the payer's account erases the couple's data and says the store subscription is cancelled in the store.
- [ ] For the same data, Home's balance, settle up and *Gastado juntos* are identical on Free and Premium.

### Scan + Dictate (Premium)

Started 2026-11-02, on request, alongside Phase 6. Additive: no change to balance math, splits, SQL views, existing
RPCs or migrations.

**Goal:** from Inicio, log an expense by photographing the receipt or by saying it, and confirm it in one tap.

**Decisions**

- Both are **Premium**, and the gate is on (2026-11-04): `PREMIUM_ENFORCED = true` in `src/lib/premium.ts`, plus
  `RECEIPT_PREMIUM_ONLY=1` on the server. A Free couple who taps Escanear, Dictar or Exportar gets the paywall with
  that benefit first; the screens redirect there too, so nothing Premium opens on Free. Typing (+) stays free.
- Escanear has **its own Edge Function, `read-receipt`, on `claude-sonnet-5-5`**, with its own allowance (30 scans per
  couple and day, `receipt_scans`), separate from the removed Gasto rápido's `ai_usage`.
- The model returns amounts **as printed text**; money.ts reads them (QUICK_ENTRY ground rule 2). Another currency is
  shown and flagged, never converted, and its total never becomes the amount.
- Dictar reuses quick entry's parser (`parseDictation()` wraps `parseQuickEntry()`), so typing and speaking agree.
- Phones often write spoken numbers as words ("veinte euros", "twenty euros", "zwanzig Euro"), so Dictar turns them
  into digits first (`src/lib/spokenNumbers.ts`, es / en / de + English in any language): only next to a currency, as
  cents, as a split (two adding to 100 once the amount is said), as a price pair ("doce cincuenta") or when it is the
  only number; "un café", "los dos" and "el tres de noviembre" stay words. The screen shows the sentence with digits.
- Drafts move between screens through a zustand store (`src/lib/draftStore.ts`), not URL params.

**Tasks**

- [x] `src/lib/expenseDraft.ts` (`ExpenseDraft`, Zod schema, `mapCategory()`), `src/lib/draftStore.ts`; `expense/new`
  reads and clears a handed-over draft. Tests: `expenseDraft.test.ts`.
- [x] Premium gate: `src/lib/premium.ts` (`PREMIUM_ENFORCED = true`, `canUse()`), `scan` / `dictate` in plans.ts; on
  Free, the cards open the paywall and the screens redirect to it. Tests: `premium.test.ts`.
- [x] Inicio › Agregar un gasto: Escanear and Dictar cards with a crown badge, and the legend line.
- [x] Dictar (`expense/dictate`): live transcript with the amount highlighted, chips, stop → prefilled form; calm
  messages for a refused mic, nothing heard, or no speech recognition. `src/lib/parseDictation.ts` + es / en / de tests.
- [x] Escanear (`expense/scan`): `expo-camera` with frame, flash, photos, Escribir; explains the permission first;
  shrinks to 1600 px / JPEG 0.6 (`src/api/receipts.ts`); dev bypass answers with the sample receipt.
- [x] `read-receipt` Edge Function + `_shared/receipt.ts` contract; `20261102000000_receipt_scans.sql`
  (`receipt_scans`, `claim_receipt_scan()`); SQL tests in `supabase/tests/receipt_scans.test.ts`.
- [x] Revisar el recibo (`expense/receipt`): receipt card, Pagó / División pickers, balance preview from splits.ts,
  mismatch / currency / unread-total notes, Editar and Agregar gasto (through `useUpsertExpense`).
- [x] Copy in es / en / de; new colour pairs in `tokens.test.ts`; docs (DESIGN, ARCHITECTURE, README, .env.example).

**Acceptance checks**

- [x] `npm run typecheck`, `npx expo lint`, `npm test` pass; `splits_parity.test.ts` untouched and green.
- [x] Tests for the parser (es / en / de), `mapCategory`, draft validation, `canUse` and the scan allowance in SQL.
- [x] Screenshots at 390 px, light and dark: Inicio, Dictar, the camera and the receipt review
  (`docs/screenshots/capture-*.png`, Expo web with dev bypass; the camera shows Chrome's fake video feed).
- [x] Dev bypass: Dictar → prefilled form → saved; Escanear → sample receipt → Agregar gasto → in Recientes, balance
  updated. Run on Expo web (2026-11-02) with a scripted speech result: "Almuerzo con Ana, 25.000 pesos, pagó Ana, a
  medias" → form $25.000 / Almuerzo con Ana → saved, $337.950 → $325.450; the sample receipt ($24.800, half) → preview
  and Home both $337.850. On web, dictation only ran with voice.ts temporarily loading the web speech module (reverted).
- [ ] Development build on a real phone: camera, photos and dictation (permissions, refusal, flash).
- [ ] Deployed `read-receipt`: a real receipt read in a few seconds; no session → 401; the 31st scan of the day → 429
  and the message; nothing about the image in the function's logs.
- [x] With `PREMIUM_ENFORCED = true`: a Free couple gets the paywall from Escanear, Dictar and Exportar (that benefit
  first) and can still type; a Premium couple gets the camera (dev bypass, web, 2026-11-04).
- [ ] `RECEIPT_PREMIUM_ONLY=1` set on the hosted project; a Free couple's direct call to read-receipt gets 403.

### iOS release

Started 2026-11-14, on request. The Android app is in Play closed testing; this brings the same app to the iPhone,
ending in TestFlight (Phase 4) and the App Store. All builds run on EAS (no Mac needed). The paid **Apple Developer
Program** membership is left for later: everything before step 3 works without it.

**1. Without an Apple membership**

- [x] app.json: remove the duplicated `CFBundleLocalizations` (expo-localization writes it from `supportedLocales`).
- [x] app.json: `ios.privacyManifests` with the required-reason APIs of the native packages (UserDefaults,
  FileTimestamp, DiskSpace, SystemBootTime), because Apple doesn't parse every static pod's manifest.
- [x] app.json: Dictar's `NSMicrophoneUsageDescription` was dropped from the iOS build (expo-camera's
  `microphonePermission: false` deleted it after expo-speech-recognition set it); expo-camera now gets the same text.
- [x] Expo Go on an iPhone (checked 2026-11-14) (`npx expo start --tunnel`): layout, safe areas, keyboard over forms, light and dark mode,
  email + Google sign-in, expenses, payments, Resumen. Dictar hides the mic and the paywall says the store is
  unavailable there; that is expected.
- [x] Escanear: name the AI provider (Anthropic) and ask for explicit consent before the first photo leaves the phone, from the
  camera and from the gallery (App Review 5.1.2(i), personal data shared with third-party AI): a first step on the
  screen, once per account and phone ([src/lib/scanConsent.ts](../src/lib/scanConsent.ts)), before the camera
  permission. Seen in Expo Go (2026-11-14).
- [x] app.json: no Face ID purpose string (expo-secure-store's English default; the app uses no biometrics).
- [x] Dictar's iOS purpose strings: speech recognition said "El reconocimiento lo hace tu teléfono", but `speech.start`
  doesn't require on-device recognition, so iOS may send the audio to Apple; it now says "con el reconocimiento de voz
  de Apple. El audio no se envía a MitiMiti", as Privacidad §2 does. The microphone one said "mientras mantienes
  pulsado", but Dictar is tap to start, tap to stop: now "mientras dictas un gasto". es, en, de.
- [x] Decide individual or organization (Ceiba Studio) enrolment: **individual** (2026-11-15), so no D-U-N-S number;
  the App Store shows the personal name as seller.

**2. Apple membership and App Store Connect**

- [ ] Apple Developer Program; Paid Apps agreement, bank and tax in App Store Connect; Small Business Program.
- [x] App record (2026-11-15, "MitiMiti: gastos en pareja", Apple ID 6835165914) for `com.ceibastudio.mitimiti` (iOS bundle id; `com.mitimiti.app` was taken on Apple, Android keeps it);
  add `submit.production.ios` (`ascAppId`, `appleTeamId`) to eas.json.
- [x] Clerk production instance (2026-11-15): Sign in with Apple credentials (Services ID `com.ceibastudio.mitimiti.signin`) (Team ID, Services ID, Key ID, `.p8` key), the iOS
  app under Native applications, `mitimiti://` allowed as redirect.

**3. Development build on an iPhone**

- [x] (2026-11-15, Apple sign-in and Test Store purchase seen on the iPhone) `eas device:create`, Developer Mode on the phone, `eas build -p ios --profile development`.
- [ ] Phase 1 checks on iOS (Apple and Google return signed in) and the Scan + Dictate permission check above.

**4. Billing on iOS** ([BILLING.md › Apple](BILLING.md))

- [x] Subscription group *Premium* (2026-11-15) with `premium_monthly` and `premium_yearly_1` (the App Store ids), 1-week free intro offer on yearly; es / en / de texts. The review screenshot waits for the TestFlight build.
- [x] (2026-11-15) RevenueCat iOS app (In-App Purchase key + App Store Connect API key), products in the `default` offering,
  App Store Server Notifications v2 (Sandbox and Production), sandbox testers.
- [x] (2026-11-15) `EXPO_PUBLIC_REVENUECAT_IOS_KEY` (`appl_…`) in the EAS production and preview environments (the preview profile builds with production).

**5. TestFlight and App Store**

- [ ] `eas build -p ios --profile production` + `eas submit -p ios`; both of us on TestFlight (internal testers).
- [ ] Listing: 6.9″ screenshots, privacy labels (with Purchase history, and photos sent to Anthropic for Escanear),
  age rating, privacy and support URLs, and the Terms of Use link in the description (or as a custom EULA), which
  Apple asks for with subscriptions.
- [ ] Review notes with a demo account that doesn't hit Clerk's new-device code; the first subscriptions submitted
  with the first version.

**Acceptance checks**

- [ ] A TestFlight build signs in with email, Google and Apple, and lands in the same couple as the Android phone.
- [ ] Dictar on iOS asks for the microphone and speech recognition, and works after allowing both.
- [ ] Bought on Android, Premium also shows on the partner's iPhone (Phase 6), and the other way round.
- [ ] Approved by App Review.

### Design v3

Started 2026-12-11 on request, on the branch `design/v3`. Handoff: [design-v3/](design-v3/) (system in
`DESIGN_V3.md`, decisions and order in `MIGRATION.md`). Decisions D1–D9 are recorded in [DESIGN.md](DESIGN.md).
Look-only steps ship over the air; native pieces (splash colour, `expo-haptics`, regenerated icons with the new
coral) wait for one store release.

- [x] Foundations: decisions recorded, v3 tokens and contrast pairs, Hanken Grotesk, splash colours, Miti's four
  faces with motion that respects Reduce Motion.
- [x] Shared components: pill buttons, cards, chips, segmented control, switch, sheet, toast, avatar (teal fill,
  white letter), progress bar, crown, headers; press scale 0.96. (The floating tab bar and the header avatar move with
  Inicio's restyle.)
- [x] Restyle, one flow per PR, no behaviour change: Inicio → Nuevo gasto → Detalle → Movimientos → Resumen +
  Presupuestos → Saldar + Pagado → Ajustes + Perfil + Premium → onboarding → legal.
  - [x] Inicio: floating hero tab bar (Ajustes still a tab, D8), header avatar → Ajustes on Inicio, Movimientos and
    Resumen, the balance stack (coral card, or «Están a mano» with Miti feliz), pills for Escanear / Dictar and the
    shortcuts, Recientes on the hero card; rows on neutral circles (D9).
  - [x] Nuevo gasto (and Editar, same form): cream background, round ×, the amount as a 60 px figure with the
    description under it, categories as wrapping chips, payer pills, split options with the 2 px ink ring, pill
    save button. Kept from today: the system keyboard and the split inline; V3-Nuevo's number pad, split sheet,
    «Repetir», «+ Crear» and «¡Gasto guardado!» screen are behaviour or new features, for later.
  - [x] Detalle: round header buttons, the category on a neutral tile, a 48 px amount, the split card with
    progress bars, Editar pinned at the bottom, Miti atento in the delete sheet. «Entre ustedes» (reactions, notes)
    and the scanned-receipt link are later features.
  - [x] Movimientos: period switcher with round arrows (shared with Resumen), the chart card and search as
    borderless surfaces, day cards with dividers, Miti dormido in the empty states. Kept from today: the search field
    always visible (V3 hides it behind a button), the chart with its legend and totals, rows with category icons
    (V3 shows a person dot). «Ver todo» to clear filters and the per-day total are later additions.
  - [x] Resumen + Presupuestos: the month's total on the hero card, «Por categoría» as a list with dividers and
    6 px bars, borderless cards, Gastos personales on the darker cream, Miti dormido when the month is empty.
    Presupuestos: borderless category cards, 44 px round − / +, the how-it-works note as a footnote. Kept from today:
    the two split cards (V3 merges them into «Quién puso qué»), category colours in bars and tiles. The week/month
    chart and day stepper on Resumen, the budget alert card, the export shortcut, the gauge with Miti and the
    monthly medal are new features, for later.
  - [x] Saldar + Pagado: 56 px avatars, the amount as a centred hero figure (as in Nuevo gasto), centred Todo /
    La mitad chips, payment ways as tiles filled with ink when chosen, the ink pill to record (was green). Pagado:
    Miti instead of the green check (feliz when they end up even, contento after a partial payment), a borderless
    balance card. Kept from today: the «Pago registrado» title and copy, the editable amount. The shield («Saldar
    les da un escudo», «¡Ganaron un escudo!») comes with the streak feature.
  - [x] Ajustes + Perfil + Premium: Ajustes' sections as small titles over borderless cards (no icon tiles), a 44 px
    avatar row with a plain «Editar», «Ver Premium» as the ink pill, Términos / Privacidad / Cerrar sesión / Borrar
    cuenta as rows with chevrons. Perfil: the chosen avatar large and centred, the grid on a card, the name fields
    stacked, the partner's read-only name with their avatar. Premium: the hero card rounded at the bottom, every
    feature on the gold tile, borderless plans with the ink ring, no rule above the pinned button. Kept from today:
    the Ajustes tab (D8), the Premium plan card on surface (V3 puts it on the hero card), Restaurar compras in the
    footer. The avatar strip inside Ajustes and the «Así te ve …» preview on Perfil are later additions.
  - [x] Onboarding: Bienvenida on the cream background (was ink in both modes) with the wordmark top left (logo
    colours checked on the background), Miti contento, the tagline as a large left-aligned title, Crear cuenta as
    the ink pill and the invitation as a white pill; Google / Apple as borderless white pills; Invitar's code boxes
    and buttons borderless. Pareja (setup), Unirse, Olvidé, Iniciar sesión and Crea tu cuenta already use the
    restyled shared pieces; Esperando is Inicio's waiting state, restyled with Inicio. Kept from today: the copy
    (V3's new headline, the three «1 · 2 · 3» steps and Miti's notes are new text, for later), the step label
    «Paso 1 de 2» (V3 shows a two-segment bar), WhatsApp not promoted to the main button on Invitar.
  - [x] Legal: Términos and Privacidad with the effective date as a chip, the intro in ink and every section on one
    card with lines between; Borrar cuenta with each thing that goes on a red-tint circle, borderless, and the
    confirmation box on its own card. Kept from today: every section open (V3 folds them; that is behaviour), no
    separate «Información legal» hub (Ajustes links both texts), the copy.
- [x] Store release prep (1.0.2): `expo-haptics` (success on save and on settle), icons re-rendered with the new
  coral, splash, SDK 58 packages updated, `version` 1.0.2. Then build and submit with `npm run ship:release`.
- [ ] **Parity** (decided 2026-12-13): every existing screen matches its V3 prototype, layout and light behaviour
  included (no backend changes), one flow per PR, each shipped over the air. Then the new features below. MXN stays
  out for now (COP · EUR · USD).
  - [x] Inicio: stack with the compact Gastado juntos (D % / M % bar → Resumen) and the month's budget tucked third
    (the goal's place until Metas); «Están a mano» with the last payment and Ver el pago; Escanear · Dictar · Exportar
    pills (crown only on Free; the shortcut row and its legend are gone); Últimos movimientos with the v3 row line;
    the waiting state (greeting, Miti a medias, Primeros pasos, Recientes). Left for features: streak chip, bell, goal.
  - [x] Movimientos: search behind a header button (2 px ink ring, "Prueba:" with the period's most used
    categories; closing clears it), the segmented on a `surface3` track with a raised knob, a 46 px strip of shared
    spending per day instead of the chart card (tap a bar → that day; hidden in Día and when nothing was shared),
    day headings with the day's expense total, rows led by the payer's 36 px circle (payments: an ink circle with
    ⇄, "Pago · Transferencia"), the line under the title starting with the category, and Ver todo when the filters
    or the search hid everything.
  - [x] Nuevo gasto + Escanear / Recibo / Dictar: Escribir · Escanear · Dictar tabs on all three (crown and paywall
    on Free), the amount typed on the app's number pad (000 for COP), one-row categories, Pagó with the two circles,
    the split behind a button with its sheet, Hoy · Ayer · Anteayer with the balance it leaves, «¡Gasto guardado!»
    (Ver en Inicio · Agregar otro gasto); Escanear on the app's colours with the camera in a rounded frame; Dictar
    with its two waves and the understood card; Revisar gasto with Fecha · Categoría · Pagó · División rows and the
    dark balance card. Elegir categoría is a sheet of the fixed categories for now; its search and «Crear» come with
    custom categories, the repeat button with Gastos fijos.
  - [x] Resumen + Presupuestos: Exportar in the header; the hero card with Semana / Mes, who paid, a bar per day and
    the ‹ day › line (→ Movimientos on that day); the alert of the budget closest to its limit; «En qué se fue» with
    dots and ink bars; Quién puso qué with each one's difference; personal spending → Movimientos. Presupuestos: the
    ring with Miti (feliz · contento · atento), dot rows with the limit between − and +, "pasos de …". Medalla del
    mes and «¡Todo en verde!» come with achievements.
  - [x] Detalle + Saldar + Pagado: Detalle's delete sheet with Miti beside the question; Saldar with the dashed
    arrow, «Ana le paga a Diego» over the amount (typed straight into it), "Pendiente en total", and Todo · La mitad
    · Otro (Otro puts the caret in the amount); Pagado says «¡Están a mano!» and «Nadie le debe a nadie» with the
    half-teal, half-coral bar when they end even; «Deshacer pago» is ink, as in V3-Pagado. «Entre ustedes» and «Ver
    el recibo escaneado» on Detalle come with reactions and notes; the shield on Saldar and Pagado with the streak.
  - [x] Ajustes + Perfil + Premium + Borrar cuenta + Información legal: Ajustes grouped as Pareja · Gastos · App ·
    Recordatorios · Cuenta, your avatar as a strip on the top card, Free with the three Premium features (Premium on
    the dark card with «Activo»), 50 / 50 · 60 / 40 · 70 / 30 · Otra with − and + and the teal/coral bar, Exportar
    movimientos and the locked currency, Cerrar sesión as a sheet, the version line. Perfil: the big avatar with the
    edit mark, four to a row, «Así te ve …». Premium: close and Restaurar compras in the hero, «Una suscripción para
    los dos», «Elige tu plan», the trial chip on teal tint, «Ya tienen Premium» on ink with confetti. Borrar cuenta:
    the export link, the store notice on gold with its button, «Mejor no, volver». Información legal is a new page
    (Privacidad, Términos, Escribirnos, Borrar, Responsable). Kept: the Ajustes tab (D8); the yearly price never as a
    monthly one (store rules); Categorías and Gastos fijos rows come with those features; the legal texts don't fold
    yet; the six code boxes come with onboarding.
  - [ ] Onboarding: Bienvenida 1·2·3, Crear cuenta / Iniciar sesión switch, Miti notes, two-part progress, Invitar
    with WhatsApp first, Unirse with six boxes.
- [ ] New features, each with migration + RLS + SQL tests: Gastos fijos, reactions and notes, Avisos, couple streak
  with shields and achievements, Metas (then the tab bar per D8), custom categories.

**Acceptance checks**

- [ ] Every restyled screen matches its `V3-*` / `V3D-*` prototype by eye, in light and dark.
- [ ] No behaviour changed: `npm run check` passes after every step, and the balance, splits and payments tests are
  untouched.
- [ ] VoiceOver / TalkBack read every restyled screen; Reduce Motion stops every animation.

## Open questions

- Default split 50/50 or proportional to income? If proportional, which ratio?
- One currency per couple enough, or do trips need a second one?
- Import past expenses from the current spreadsheet / notes?
- Should a settle-up need confirmation from the person receiving the money?
- ~~What is paid vs. free, and is the subscription per couple or per person?~~ Decided 2026-10-23: one
  subscription per couple, Free keeps the core; see [Phase 6](#phase-6--billing-current).
- ~~App name and icon?~~ Decided 2026-10-23: **MitiMiti** (formerly "a medias", which is taken on Google Play), with
  Miti as logo and app icon; see [DESIGN.md › Brand](DESIGN.md#brand).
