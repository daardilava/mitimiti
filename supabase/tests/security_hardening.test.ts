// 20261204020000_security_hardening.sql: claim_ai_call closed to the app, fixed search_path on the last three
// functions, and record_settlement taking the phone's date only within a day of the server's.
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type As } from './db';

const DIEGO = 'user_2secDiegoAAAAAAAAAAAAAAA';
const ANA = 'user_2secAnaBBBBBBBBBBBBBBBBB';

let db: PGlite;
let as: As;

beforeAll(async () => {
  ({ db, as } = await createTestDb());
  const [h] = await as<{ join_code: string }>(DIEGO, `select join_code from create_household('Diego', 'Ana', 'COP', 'half', 50::smallint)`);
  await as(ANA, `select join_household($1, 'Ana')`, [h.join_code]);
  // Ana owes Diego 50.000.
  await as(DIEGO, `select upsert_expense(null, $1, 100000, 'super', 'Mercado', '2026-12-01', 'half')`, [DIEGO]);
}, 60_000);

const settle = (paidOn: string | null) =>
  as<{ paid_on: string }>(ANA, `select paid_on::text from record_settlement(1000, 'transfer', $1::date)`, [paidOn]);
const day = (offset: number) => `(current_date + ${offset})::text`;
const serverDay = async (offset: number) => (await db.query<{ d: string }>(`select ${day(offset)} as d`)).rows[0].d;

describe('claim_ai_call', () => {
  it('can no longer be called by a signed-in user or anyone else', async () => {
    await expect(as(DIEGO, `select claim_ai_call()`)).rejects.toThrow(/permission denied/);
    await expect(as(null, `select claim_ai_call()`)).rejects.toThrow(/permission denied/);
  });
});

describe('search_path', () => {
  it('is fixed on every function in public', async () => {
    const { rows } = await db.query<{ proname: string }>(
      `select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and not exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%')`,
    );
    expect(rows).toEqual([]);
  });

  it('still reads the caller from the token', async () => {
    expect(await as(DIEGO, `select requesting_user_id() as id`)).toEqual([{ id: DIEGO }]);
    expect(await as(null, `select requesting_user_id() as id`)).toEqual([{ id: null }]);
  });
});

describe('record_settlement payment date', () => {
  it("takes the phone's date when it is yesterday, today or tomorrow on the server", async () => {
    for (const offset of [-1, 0, 1]) {
      const wanted = await serverDay(offset);
      expect(await settle(wanted)).toEqual([{ paid_on: wanted }]);
    }
  });

  it('uses the server date when the app sends none', async () => {
    expect(await settle(null)).toEqual([{ paid_on: await serverDay(0) }]);
  });

  it('refuses a date further away, and records nothing', async () => {
    const before = await as<{ n: number }>(DIEGO, `select count(*)::int as n from settlements`);
    await expect(settle(await serverDay(-2))).rejects.toThrow(/invalid_paid_on/);
    await expect(settle(await serverDay(2))).rejects.toThrow(/invalid_paid_on/);
    await expect(settle('2027-12-03')).rejects.toThrow(/invalid_paid_on/);
    expect(await as(DIEGO, `select count(*)::int as n from settlements`)).toEqual(before);
  });
});
