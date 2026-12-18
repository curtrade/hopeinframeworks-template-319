import { Prisma } from '../generated/prisma/client.js';

const minorUnitsPerMajor = 100;

function checkMinorUnits(amount: Prisma.Decimal): void {
  if (!amount.isInteger() || amount.lt(-2147483648) || amount.gt(2147483647)) {
    throw new RangeError('Minor units must fit in a GraphQL Int');
  }
}

export function toMinorUnits(amount: Prisma.Decimal): number {
  if (amount.decimalPlaces() > 2) {
    throw new RangeError('Amount has more than two decimal places');
  }

  const units = amount.times(minorUnitsPerMajor);
  checkMinorUnits(units);
  return units.toNumber();
}

export function fromMinorUnits(amount: number): Prisma.Decimal {
  const units = new Prisma.Decimal(amount);
  checkMinorUnits(units);
  return units.div(minorUnitsPerMajor);
}
