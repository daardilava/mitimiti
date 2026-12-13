// What Nuevo gasto says under the form, and on «¡Gasto guardado!» (V3-Nuevo): the balance between the two once this
// expense is in, in words. Pure: the screen passes the current balance (balance_view, positive = the partner owes
// me) and, when editing, the expense as it was saved, so its old effect is taken out first.
import { expenseEffect, type ExpenseLike } from './splits';

export type BalancePreview =
  | { kind: 'empty' }
  /** A personal expense that was personal before too (or is new): the balance doesn't move. */
  | { kind: 'unchanged' }
  | { kind: 'even' }
  /** After saving, the partner owes me `amountMinor`. */
  | { kind: 'owedToYou'; amountMinor: number }
  /** After saving, I owe the partner `amountMinor`. */
  | { kind: 'youOwe'; amountMinor: number }
  /** The balance isn't known yet (still loading or offline): only this expense's own effect, `amountMinor` > 0. */
  | { kind: 'addsOwedToYou'; amountMinor: number }
  | { kind: 'addsYouOwe'; amountMinor: number };

export function previewBalance(draft: ExpenseLike, me: string, balance: number | undefined, previous?: ExpenseLike): BalancePreview {
  if (draft.amountMinor <= 0) return { kind: 'empty' };
  const effect = expenseEffect(draft, me);
  const before = previous ? expenseEffect(previous, me) : 0;
  if (effect === before) return { kind: 'unchanged' };
  if (balance === undefined) {
    const change = effect - before;
    return change > 0 ? { kind: 'addsOwedToYou', amountMinor: change } : { kind: 'addsYouOwe', amountMinor: -change };
  }
  const after = balance - before + effect;
  if (after === 0) return { kind: 'even' };
  return after > 0 ? { kind: 'owedToYou', amountMinor: after } : { kind: 'youOwe', amountMinor: -after };
}
