import type { Expense } from "./api/types";

/** The single currency every expense's amountBase is already frozen into. */
export const BASE_CURRENCY = "EUR";

export interface CurrencyTotal {
  currency: string;
  amount: number;
}

/**
 * Sums each expense's own amount, grouped by its own recorded currency —
 * "trip currency" in the sense of "what was actually paid, in whatever
 * currency it was paid in", which can be more than one. Expenses with a
 * missing amount (Family G) contribute nothing to any total rather than
 * being treated as zero, which would understate nobody's spend but silently
 * hide that a price is missing.
 */
export function totalsByCurrency(expenses: Expense[]): CurrencyTotal[] {
  const totals = new Map<string, number>();
  for (const expense of expenses) {
    if (expense.amount === undefined) continue;
    totals.set(
      expense.currency,
      (totals.get(expense.currency) ?? 0) + expense.amount,
    );
  }
  return [...totals.entries()].map(([currency, amount]) => ({
    currency,
    amount,
  }));
}

/** The single comparable total across every currency, in BASE_CURRENCY. */
export function totalBaseCurrency(expenses: Expense[]): number {
  return expenses.reduce((sum, expense) => sum + (expense.amountBase ?? 0), 0);
}

export interface Balance {
  fromTravelerId: string;
  toTravelerId: string;
  /** Always in BASE_CURRENCY — the only currency every expense can be safely compared in. */
  amountBase: number;
}

const SETTLED_THRESHOLD_BASE = 0.01;

/**
 * Simplified settle-up: nets what each traveler paid against their share of
 * every expense (converted to BASE_CURRENCY via that expense's own frozen
 * amountBase, since two expenses in the same list can be in different
 * currencies), then greedily matches debtors to creditors to minimize the
 * number of transfers. An expense with a missing amount contributes to
 * nobody's balance — there is no base amount to net it against.
 */
export function simplifyBalances(
  expenses: Expense[],
  travelerIds: string[],
): Balance[] {
  const net = new Map<string, number>(travelerIds.map((id) => [id, 0]));

  for (const expense of expenses) {
    if (expense.amount === undefined || expense.amountBase === undefined)
      continue;
    net.set(
      expense.payerId,
      (net.get(expense.payerId) ?? 0) + expense.amountBase,
    );
    for (const share of expense.shares) {
      const shareBase = (share.amount / expense.amount) * expense.amountBase;
      net.set(share.travelerId, (net.get(share.travelerId) ?? 0) - shareBase);
    }
  }

  const debtors = [...net.entries()]
    .filter(([, amount]) => amount < -SETTLED_THRESHOLD_BASE)
    .map(([id, amount]) => ({ id, amount: -amount }))
    .sort((a, b) => b.amount - a.amount);
  const creditors = [...net.entries()]
    .filter(([, amount]) => amount > SETTLED_THRESHOLD_BASE)
    .map(([id, amount]) => ({ id, amount }))
    .sort((a, b) => b.amount - a.amount);

  const balances: Balance[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;
  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex]!;
    const creditor = creditors[creditorIndex]!;
    const amount = Math.min(debtor.amount, creditor.amount);

    balances.push({
      fromTravelerId: debtor.id,
      toTravelerId: creditor.id,
      amountBase: Math.round(amount * 100) / 100,
    });

    debtor.amount -= amount;
    creditor.amount -= amount;
    if (debtor.amount < SETTLED_THRESHOLD_BASE) debtorIndex++;
    if (creditor.amount < SETTLED_THRESHOLD_BASE) creditorIndex++;
  }

  return balances;
}
