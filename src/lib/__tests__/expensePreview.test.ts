import { describe, expect, it } from 'vitest';
import { previewBalance } from '../expensePreview';

const ME = 'user_me';
const PARTNER = 'user_partner';

describe('previewBalance', () => {
  it('asks for the amount first', () => {
    expect(previewBalance({ paidBy: ME, amountMinor: 0, splitMode: 'half' }, ME, 1000)).toEqual({ kind: 'empty' });
  });

  it('adds the expense to the current balance', () => {
    // I paid 12,50 € half and half; the partner already owed me 44,04 €.
    expect(previewBalance({ paidBy: ME, amountMinor: 1250, splitMode: 'half' }, ME, 4404)).toEqual({ kind: 'owedToYou', amountMinor: 5029 });
    // The partner paid all of it for me while I was owed 10 €: now I owe 40 €.
    expect(previewBalance({ paidBy: PARTNER, amountMinor: 5000, splitMode: 'other' }, ME, 1000)).toEqual({ kind: 'youOwe', amountMinor: 4000 });
  });

  it('says when they end up even', () => {
    expect(previewBalance({ paidBy: PARTNER, amountMinor: 2000, splitMode: 'half' }, ME, 1000)).toEqual({ kind: 'even' });
  });

  it('a personal expense leaves the balance as it is', () => {
    expect(previewBalance({ paidBy: ME, amountMinor: 9900, splitMode: 'personal' }, ME, -300)).toEqual({ kind: 'unchanged' });
  });

  it('takes the old version out when editing', () => {
    const previous = { paidBy: ME, amountMinor: 2000, splitMode: 'half' as const };
    // Balance 5000 already includes +1000 from this expense; now it's 3000 half: +1500.
    expect(previewBalance({ ...previous, amountMinor: 3000 }, ME, 5000, previous)).toEqual({ kind: 'owedToYou', amountMinor: 5500 });
    // Same effect as before: nothing moves.
    expect(previewBalance({ ...previous, category: 'super' } as typeof previous, ME, 5000, previous)).toEqual({ kind: 'unchanged' });
    // Shared → personal does move the balance.
    expect(previewBalance({ ...previous, splitMode: 'personal' }, ME, 5000, previous)).toEqual({ kind: 'owedToYou', amountMinor: 4000 });
  });

  it('falls back to this expense alone while the balance is unknown', () => {
    expect(previewBalance({ paidBy: ME, amountMinor: 1001, splitMode: 'half' }, ME, undefined)).toEqual({ kind: 'addsOwedToYou', amountMinor: 500 });
    expect(previewBalance({ paidBy: PARTNER, amountMinor: 1000, splitMode: 'pct', splitPct: 70 }, ME, undefined)).toEqual({ kind: 'addsYouOwe', amountMinor: 300 });
  });
});
