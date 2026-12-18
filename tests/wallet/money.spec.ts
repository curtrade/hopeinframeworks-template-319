import { expect, test } from '@jest/globals';
import { Prisma } from '../../src/generated/prisma/client.js';
import { fromMinorUnits, toMinorUnits } from '../../src/wallet/money.js';

test('converts 12.34 USD to 1234 cents and back', () => {
  const dollars = new Prisma.Decimal('12.34');
  const cents = toMinorUnits(dollars);
  expect(cents).toBe(1234);
  expect(fromMinorUnits(cents).equals(dollars)).toBe(true);
});

test('adds decimal amounts before converting to cents', () => {
  expect(toMinorUnits(new Prisma.Decimal('0.10').plus('0.20'))).toBe(30);
});

test.each([-2147483648, -1, 0, 2147483647])(
  'preserves signed amounts within GraphQL Int range: %i',
  (amount) => {
    expect(toMinorUnits(fromMinorUnits(amount))).toBe(amount);
  },
);

test.each(['0.001', '1.000000000000000000001', '21474836.48', '-21474836.49'])(
  'rejects amounts that cannot be represented in cents: %s',
  (amount) => {
    expect(() => toMinorUnits(new Prisma.Decimal(amount))).toThrow(RangeError);
  },
);

test.each([0.5, 2147483648, -2147483649, NaN])(
  'rejects invalid minor units: %s',
  (amount) => {
    expect(() => fromMinorUnits(amount)).toThrow(RangeError);
  },
);
