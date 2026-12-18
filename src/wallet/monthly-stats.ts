import { Prisma, type Transaction } from '../generated/prisma/client.js';
import { toMinorUnits } from './money.js';
import { type Entry, signedEntry } from './wallet.calculations.js';

type Movement = Entry & Pick<Transaction, 'accountFromId' | 'accountToId'>;
type Account = {
  id: number;
  currency: string;
  incoming: readonly Movement[];
  outgoing: readonly Movement[];
};

type Totals = {
  month: string;
  currency: string;
  income: Prisma.Decimal;
  expense: Prisma.Decimal;
  count: number;
};

function* externalMovements(accounts: readonly Account[]) {
  const owned = new Set(accounts.map((account) => account.id));
  for (const account of accounts) {
    for (const direction of ['incoming', 'outgoing'] as const) {
      for (const movement of account[direction]) {
        if (movement.status !== 'COMPLETED') continue;
        const other =
          direction === 'incoming'
            ? movement.accountFromId
            : movement.accountToId;
        if (other !== null && owned.has(other)) continue;
        yield {
          ...signedEntry(movement, direction),
          currency: account.currency,
        };
      }
    }
  }
}

export function monthlyStats(accounts: readonly Account[]) {
  const groups = new Map<string, Totals>();
  for (const { currency, amount, createdAt } of externalMovements(accounts)) {
    const month = createdAt.toISOString().slice(0, 7);
    const key = month + currency;
    const totals = groups.get(key) ?? {
      month,
      currency,
      income: new Prisma.Decimal(0),
      expense: new Prisma.Decimal(0),
      count: 0,
    };
    if (amount.isNegative()) totals.expense = totals.expense.minus(amount);
    else totals.income = totals.income.plus(amount);
    totals.count++;
    groups.set(key, totals);
  }

  return [...groups.values()]
    .sort(
      (a, b) =>
        b.month.localeCompare(a.month) || a.currency.localeCompare(b.currency),
    )
    .map((group) => ({
      ...group,
      income: toMinorUnits(group.income),
      expense: toMinorUnits(group.expense),
    }));
}
