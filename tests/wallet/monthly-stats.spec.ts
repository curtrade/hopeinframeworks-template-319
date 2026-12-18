import { expect, test } from '@jest/globals';
import { fromMinorUnits } from '../../src/wallet/money.js';
import { monthlyStats } from '../../src/wallet/monthly-stats.js';

const credit = {
  id: 1,
  accountFromId: null,
  accountToId: 101,
  status: 'COMPLETED',
  amount: fromMinorUnits(1000),
  createdAt: new Date('2026-01-01T00:00:00Z'),
  parentId: null,
} as const;

const debit = {
  ...credit,
  id: 2,
  accountFromId: 101,
  accountToId: 801,
  amount: fromMinorUnits(250),
};

const usd = { id: 101, currency: 'USD', incoming: [credit], outgoing: [debit] };
const january = {
  month: '2026-01',
  currency: 'USD',
  income: 1000,
  expense: 250,
  count: 2,
};

test('keeps currencies separate in the same month', () => {
  const euro = {
    ...credit,
    id: 3,
    accountToId: 102,
    amount: fromMinorUnits(300),
  };
  expect(
    monthlyStats([
      usd,
      { id: 102, currency: 'EUR', incoming: [euro], outgoing: [] },
    ]),
  ).toEqual([
    { month: '2026-01', currency: 'EUR', income: 300, expense: 0, count: 1 },
    january,
  ]);
});

test('combines external credits across accounts and skips both sides of an internal transfer', () => {
  const transfer = { ...debit, id: 3, accountToId: 102 };
  const extra = { ...credit, id: 4, accountToId: 102 };
  expect(
    monthlyStats([
      { ...usd, outgoing: [debit, transfer] },
      { id: 102, currency: 'USD', incoming: [transfer, extra], outgoing: [] },
    ]),
  ).toEqual([{ ...january, income: 2000, count: 3 }]);
});

test('holds and failed payments do not create a group', () => {
  expect(
    monthlyStats([
      {
        ...usd,
        incoming: [{ ...credit, status: 'HELD' }],
        outgoing: [{ ...debit, status: 'FAILED' }],
      },
    ]),
  ).toEqual([]);
});

test('posts a refund to the UTC month in which it arrived', () => {
  const refund = {
    ...credit,
    id: 3,
    accountFromId: 801,
    amount: fromMinorUnits(50),
    parentId: debit.id,
    createdAt: new Date('2026-01-31T19:00:00-05:00'),
  };
  expect(monthlyStats([{ ...usd, incoming: [credit, refund] }])).toEqual([
    { month: '2026-02', currency: 'USD', income: 50, expense: 0, count: 1 },
    january,
  ]);
});

test('rejects a monthly total outside the GraphQL Int range', () => {
  const large = { ...credit, id: 3, amount: fromMinorUnits(2147483647) };
  expect(() => monthlyStats([{ ...usd, incoming: [credit, large] }])).toThrow(
    RangeError,
  );
});
