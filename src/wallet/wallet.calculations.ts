import { Prisma, type Transaction } from '../generated/prisma/client.js';
import { toMinorUnits } from './money.js';

const ACCOUNT_UNITS = 'cents';

export type Entry = Pick<
  Transaction,
  'id' | 'status' | 'parentId' | 'createdAt'
> & {
  amount: number | Prisma.Decimal;
};

type AccountLedger = {
  id: number;
  currency: string;
  incoming: readonly Entry[];
  outgoing: readonly Entry[];
};

export function signedEntry(entry: Entry, direction: 'incoming' | 'outgoing') {
  const { id, status, parentId, createdAt } = entry;
  const amount = new Prisma.Decimal(entry.amount);
  return {
    id,
    status,
    parentId,
    createdAt,
    amount: direction === 'incoming' ? amount : amount.negated(),
  };
}

export function calculateFunds(account: AccountLedger) {
  const entries = [
    ...account.incoming.map((row) => signedEntry(row, 'incoming')),
    ...account.outgoing.map((row) => signedEntry(row, 'outgoing')),
  ];
  const closedHolds = new Set<number>();
  let balance = new Prisma.Decimal(0);
  for (const entry of entries) {
    if (entry.status === 'COMPLETED') balance = balance.plus(entry.amount);
    if (entry.parentId !== null && entry.status !== 'HELD') {
      closedHolds.add(entry.parentId);
    }
  }

  let available = balance;
  for (const entry of account.outgoing) {
    if (entry.status === 'HELD' && !closedHolds.has(entry.id)) {
      available = available.minus(entry.amount);
    }
  }

  return { entries, balance, available };
}

export function calculateAccount(account: AccountLedger) {
  const { entries, balance, available } = calculateFunds(account);
  const transactions = entries
    .sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id,
    )
    .map((entry) => ({
      ...entry,
      currency: account.currency,
      amount: toMinorUnits(entry.amount),
    }));

  return {
    id: account.id,
    currency: account.currency,
    units: ACCOUNT_UNITS,
    balance: toMinorUnits(balance),
    available: toMinorUnits(available),
    transactions,
  };
}
