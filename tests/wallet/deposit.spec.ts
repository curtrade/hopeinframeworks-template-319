import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, test } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { GraphQLSchemaHost } from '@nestjs/graphql';
import { graphql } from 'graphql';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { WalletService } from '../../src/wallet/wallet.service.js';

const database = process.env.TEST_DATABASE_URL;
const integration = database ? test : test.skip;
const keys: string[] = [];
let app: INestApplication;

beforeAll(async () => {
  if (database) process.env.DATABASE_URL = database;
  app = await NestFactory.create(AppModule, {
    logger: false,
    abortOnError: false,
  });
  await app.init();
});

afterAll(async () => {
  try {
    if (database && keys.length) {
      await app.get(PrismaService).transaction.deleteMany({
        where: { idempotencyKey: { in: keys } },
      });
    }
  } finally {
    await app.close();
  }
});

function input() {
  const idempotencyKey = randomUUID();
  keys.push(idempotencyKey);
  return { accountId: 101, amount: 125, currency: 'USD', idempotencyKey };
}

function deposit(data: Record<string, unknown>) {
  return graphql({
    schema: app.get(GraphQLSchemaHost).schema,
    source: `mutation($input: DepositInput!) {
      deposit(input: $input) { transaction { id amount currency createdAt } replayed }
    }`,
    variableValues: { input: data },
  });
}

test('rejects zero and malformed keys before writing', async () => {
  const zero = await deposit({ ...input(), amount: 0 });
  expect(zero.errors?.[0].message).toBe('Amount must be positive');
  const invalid = await deposit({ ...input(), idempotencyKey: 'abc' });
  expect(invalid.errors?.[0].message).toBe('Invalid idempotency key');
});

integration('credits once and rejects reuse with another amount', async () => {
  const data = input();
  const balance = async () =>
    (await app.get(WalletService).findUser('Alice')).accounts[0].balance;
  const before = await balance();
  const first = await deposit(data);
  expect(first.errors).toBeUndefined();
  expect(first.data?.deposit).toMatchObject({
    replayed: false,
    transaction: {
      amount: 125,
      currency: 'USD',
      id: expect.any(Number),
      createdAt: expect.any(String),
    },
  });
  const replay = await deposit(data);
  expect(replay.data?.deposit).toEqual({
    ...(first.data?.deposit as Record<string, unknown>),
    replayed: true,
  });
  const conflict = await deposit({ ...data, amount: 126 });
  expect(conflict.errors?.[0].message).toBe('Idempotency key conflict');
  expect(await balance()).toBe(before + 125);
});

integration('serializes simultaneous retries', async () => {
  const data = input();
  const service = app.get(WalletService);
  const results = await Promise.all([
    service.deposit(data),
    service.deposit(data),
  ]);
  expect(results.map((r) => r.replayed).sort()).toEqual([false, true]);
  expect(results[0].transaction).toEqual(results[1].transaction);
});

integration('only one account can claim a key', async () => {
  const data = input();
  const results = await Promise.all([
    deposit(data),
    deposit({ ...data, accountId: 102 }),
  ]);
  expect(results.filter((r) => r.data?.deposit)).toHaveLength(1);
  expect(results.flatMap((r) => r.errors?.map((e) => e.message) ?? [])).toEqual(
    ['Idempotency key conflict'],
  );
});

integration('checks the target account and currency', async () => {
  expect(
    (await deposit({ ...input(), currency: 'EUR' })).errors?.[0].message,
  ).toBe('Currency mismatch');
  expect(
    (await deposit({ ...input(), accountId: -1 })).errors?.[0].message,
  ).toBe('Account not found');
});
