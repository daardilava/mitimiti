// Invite codes last 30 days (20261204000000_invite_30_days.sql), from creating the couple and from a new code alike,
// and src/lib/joinCode.ts says the same number.
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { JOIN_CODE_DAYS } from '../../src/lib/joinCode';
import { createTestDb, type As } from './db';

const ANA = 'user_ana';
const DIEGO = 'user_diego';
const DAY = 86_400_000;

let db: PGlite;
let as: As;

beforeAll(async () => {
  ({ db, as } = await createTestDb());
}, 60_000);

const daysLeft = (expiresAt: string | Date) => (new Date(expiresAt).getTime() - Date.now()) / DAY;

describe('invite code lifetime', () => {
  it('a new couple gets a code for 30 days', async () => {
    const [h] = await as<{ join_code_expires_at: string }>(DIEGO, `select join_code_expires_at from create_household('Diego', 'Ana', 'EUR', 'half', 50::smallint)`);
    expect(daysLeft(h.join_code_expires_at)).toBeGreaterThan(JOIN_CODE_DAYS - 0.01);
    expect(daysLeft(h.join_code_expires_at)).toBeLessThanOrEqual(JOIN_CODE_DAYS);
  });

  it('an expired code is refused, and the new 30-day one lets the partner in', async () => {
    // Members can't write households; age the code as the database owner.
    await db.query(`update households set join_code_expires_at = now() - interval '1 day'`);
    const [old] = await as<{ join_code: string }>(DIEGO, `select join_code from households`);
    const [refused] = await as<{ join_household: { ok: boolean; error: string } }>(ANA, `select join_household($1, 'Ana')`, [old.join_code]);
    expect(refused.join_household).toEqual({ ok: false, error: 'expired_code' });

    const [{ regenerate_join_code: code }] = await as<{ regenerate_join_code: string }>(DIEGO, `select regenerate_join_code()`);
    const [h] = await as<{ join_code: string; join_code_expires_at: string }>(DIEGO, `select join_code, join_code_expires_at from households`);
    expect(h.join_code).toBe(code);
    expect(daysLeft(h.join_code_expires_at)).toBeGreaterThan(JOIN_CODE_DAYS - 0.01);

    const [joined] = await as<{ join_household: { ok: boolean } }>(ANA, `select join_household($1, 'Ana')`, [code]);
    expect(joined.join_household.ok).toBe(true);
  });
});
