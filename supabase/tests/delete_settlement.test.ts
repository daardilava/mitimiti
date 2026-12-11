// Undoing a payment (20261204010000_delete_settlement.sql): either member can, the balance comes back, the change is
// in audit_log, and nobody outside the couple can touch it.
import { beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type As } from './db';

const DIEGO = 'user_diego';
const ANA = 'user_ana';
const EVE = 'user_eve';

let as: As;
let paymentId: string;
let yesterday: string; // record_settlement only accepts today ± 1 day (20261204020000_security_hardening.sql)

const net = async (user: string) => {
  const [row] = await as<{ net_minor: string }>(user, `select net_minor from balance_view where user_id = $1`, [user]);
  return Number(row.net_minor);
};

beforeAll(async () => {
  ({ as } = await createTestDb());
  const [h] = await as<{ join_code: string }>(DIEGO, `select join_code from create_household('Diego', 'Ana', 'COP', 'half', 50::smallint)`);
  await as(ANA, `select join_household($1, 'Ana')`, [h.join_code]);
  await as(DIEGO, `select upsert_expense(null, $1, 100000, 'super', 'Mercado', '2026-12-01', 'half')`, [DIEGO]);
  await as(EVE, `select create_household('Eve', 'Bob', 'COP', 'half', 50::smallint)`);
  const [d] = await as<{ day: string }>(ANA, `select (current_date - 1)::text as day`);
  yesterday = d.day;
  const [t] = await as<{ id: string }>(ANA, `select (record_settlement(30000, 'transfer', $1::date)).id`, [yesterday]);
  paymentId = t.id;
}, 60_000);

describe('delete_settlement', () => {
  it('keeps the date the phone sent', async () => {
    const [t] = await as<{ paid_on: string }>(ANA, `select paid_on::text from settlements where id = $1`, [paymentId]);
    expect(t.paid_on).toBe(yesterday);
    expect(await net(DIEGO)).toBe(20000);
  });

  it('refuses someone outside the couple', async () => {
    await expect(as(EVE, `select delete_settlement($1)`, [paymentId])).rejects.toThrow(/settlement_not_found/);
    await expect(as(null, `select delete_settlement($1)`, [paymentId])).rejects.toThrow();
  });

  it('either member undoes it: the balance comes back and audit_log has who', async () => {
    await as(DIEGO, `select delete_settlement($1)`, [paymentId]);
    expect(await net(DIEGO)).toBe(50000);
    expect(await net(ANA)).toBe(-50000);
    const [row] = await as<{ deleted: boolean }>(ANA, `select deleted_at is not null as deleted from settlements where id = $1`, [paymentId]);
    expect(row.deleted).toBe(true);
    const [audit] = await as<{ actor: string }>(ANA, `select actor from audit_log where entity_id = $1 and action = 'update'`, [paymentId]);
    expect(audit.actor).toBe(DIEGO);
  });

  it('a payment already undone cannot be undone again', async () => {
    await expect(as(ANA, `select delete_settlement($1)`, [paymentId])).rejects.toThrow(/settlement_not_found/);
  });

  it('after an undo the full amount can be paid again', async () => {
    await as(ANA, `select record_settlement(50000, 'cash')`);
    expect(await net(DIEGO)).toBe(0);
  });
});
