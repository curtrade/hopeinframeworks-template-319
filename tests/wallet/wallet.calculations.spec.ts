import { expect, test } from '@jest/globals';
import { fromMinorUnits } from '../../src/wallet/money.js';
import { calculateAccount } from '../../src/wallet/wallet.calculations.js';

const credit = {
  id: 1,
  status: 'COMPLETED',
  amount: fromMinorUnits(1000),
  parentId: null,
  createdAt: new Date('2026-01-02T00:00:00Z'),
} as const;
const debit = { ...credit, id: 2, amount: fromMinorUnits(250) };
const hold = {
  ...credit,
  id: 3,
  status: 'HELD',
  amount: fromMinorUnits(300),
} as const;
const account = {
  id: 101,
  currency: 'USD',
  incoming: [credit],
  outgoing: [debit, hold],
};

test('an open outgoing hold reduces only available funds', () => {
  expect(calculateAccount(account)).toMatchObject({
    balance: 750,
    available: 450,
  });
});

test.each([
  ['FAILED', 750],
  ['COMPLETED', 550],
] as const)('%s child releases the entire hold', (status, expected) => {
  const child = {
    ...debit,
    id: 4,
    status,
    parentId: hold.id,
    amount: fromMinorUnits(200),
  };
  expect(
    calculateAccount({ ...account, outgoing: [child, debit, hold] }),
  ).toMatchObject({ balance: expected, available: expected });
});

test('incoming holds and failed payments do not affect either total', () => {
  const failed = { ...debit, status: 'FAILED' } as const;
  expect(
    calculateAccount({ ...account, incoming: [hold], outgoing: [failed] }),
  ).toMatchObject({ balance: 0, available: 0 });
});

test('history includes all statuses, newest first, then highest id', () => {
  const failed = {
    ...debit,
    id: 4,
    status: 'FAILED',
    createdAt: new Date('2026-01-01T00:00:00Z'),
  } as const;
  const result = calculateAccount({
    ...account,
    outgoing: [failed, debit, hold],
  });
  expect(result.transactions).toEqual([
    { ...hold, amount: -300, currency: 'USD' },
    { ...debit, amount: -250, currency: 'USD' },
    { ...credit, amount: 1000, currency: 'USD' },
    { ...failed, amount: -250, currency: 'USD' },
  ]);
});

test('the units label stays the same across currencies', () => {
  expect(calculateAccount({ ...account, currency: 'GBP' })).toMatchObject({
    units: 'cents',
  });
});

test('an empty account has zero totals and no history', () => {
  expect(
    calculateAccount({ id: 103, currency: 'EUR', incoming: [], outgoing: [] }),
  ).toEqual({
    id: 103,
    currency: 'EUR',
    units: 'cents',
    balance: 0,
    available: 0,
    transactions: [],
  });
});

test('rejects overflow of the total even if each credit fits', () => {
  const large = { ...credit, id: 5, amount: fromMinorUnits(2147483647) };
  expect(() =>
    calculateAccount({ ...account, incoming: [large, credit] }),
  ).toThrow(RangeError);
});
