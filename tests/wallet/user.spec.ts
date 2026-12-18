import { fromMinorUnits } from '../../src/wallet/money.js';
import { afterAll, beforeAll, expect, jest, test } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { GraphQLSchemaHost } from '@nestjs/graphql';
import { graphql } from 'graphql';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

const source = `
  query Wallet($name: String!) {
    user(name: $name) {
      name
      accounts { currency units balance available transactions { amount createdAt } }
      monthlyStats { month income expense count }
    }
  }
`;
const createdAt = new Date('2026-01-01T00:00:00Z');
const alice = {
  id: 1,
  name: 'Alice',
  accounts: [
    {
      id: 101,
      currency: 'USD',
      incoming: [
        {
          id: 1,
          accountFromId: null,
          accountToId: 101,
          amount: fromMinorUnits(1234),
          idempotencyKey: null,
          status: 'COMPLETED',
          parentId: null,
          createdAt,
        },
      ],
      outgoing: [],
    },
  ],
};
let app: INestApplication;
beforeAll(async () => {
  app = await NestFactory.create(AppModule, {
    logger: false,
    abortOnError: false,
  });
  await app.init();
  jest
    .spyOn(app.get(PrismaService).user, 'findMany')
    .mockResolvedValue([alice]);
});
afterAll(async () => {
  await app?.close();
});

function query(name: string, document = source) {
  return graphql({
    schema: app.get(GraphQLSchemaHost).schema,
    source: document,
    variableValues: { name },
  });
}

test('returns the requested wallet fields in minor units', async () => {
  const result = await query('Alice');
  expect(result.errors).toBeUndefined();
  expect(result.data?.user).toEqual({
    name: 'Alice',
    accounts: [
      {
        currency: 'USD',
        units: 'cents',
        balance: 1234,
        available: 1234,
        transactions: [{ amount: 1234, createdAt: createdAt.toISOString() }],
      },
    ],
    monthlyStats: [{ month: '2026-01', income: 1234, expense: 0, count: 1 }],
  });
});

test('distinguishes accounts in the same currency by id', async () => {
  const second = { id: 102, currency: 'USD', incoming: [], outgoing: [] };
  const user = { ...alice, accounts: [...alice.accounts, second] };
  jest
    .spyOn(app.get(PrismaService).user, 'findMany')
    .mockResolvedValueOnce([user]);
  const result = await query(
    'Alice',
    'query($name: String!) { user(name: $name) { accounts { id currency balance } } }',
  );
  expect(result.errors).toBeUndefined();
  expect(result.data?.user).toEqual({
    accounts: [
      { id: 101, currency: 'USD', balance: 1234 },
      { id: 102, currency: 'USD', balance: 0 },
    ],
  });
});

test('reports a missing exact match', async () => {
  jest.spyOn(app.get(PrismaService).user, 'findMany').mockResolvedValueOnce([]);
  const result = await query('ALICE');
  expect(result.errors?.[0].message).toBe('User not found');
});

test('rejects two users with the same name', async () => {
  jest
    .spyOn(app.get(PrismaService).user, 'findMany')
    .mockResolvedValueOnce([alice, { ...alice, id: 2 }]);
  const result = await query('Alice');
  expect(result.errors?.[0].message).toBe('Ambiguous user name');
});

test('exposes currency on history and monthly groups and keeps ping', async () => {
  const result = await query(
    'Alice',
    `query($name: String!) {
    ping user(name: $name) { accounts { transactions { currency } } monthlyStats { currency } }
  }`,
  );
  expect(result.data).toEqual({
    ping: 'pong',
    user: {
      accounts: [{ transactions: [{ currency: 'USD' }] }],
      monthlyStats: [{ currency: 'USD' }],
    },
  });
});
