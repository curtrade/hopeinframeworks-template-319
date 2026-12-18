import { randomUUID } from 'node:crypto';
import { expect, test } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { GraphQLSchemaHost } from '@nestjs/graphql';
import { graphql } from 'graphql';
import { apps, fundedAccount, integration, prisma } from './wallet.fixture.js';

function withdraw(
  app: INestApplication,
  accountId: number,
  idempotencyKey: string,
  amount = 700,
) {
  return graphql({
    schema: app.get(GraphQLSchemaHost).schema,
    source: `mutation($input: WithdrawInput!) {
      withdraw(input: $input) { transaction { id amount currency } replayed }
    }`,
    variableValues: {
      input: { accountId, amount, currency: 'USD', idempotencyKey },
    },
  });
}

test('rejects negative withdrawals', async () => {
  const result = await withdraw(apps[0], 101, randomUUID(), -1);
  expect(result.errors?.[0].message).toBe('Amount must be positive');
});

integration(
  'only one replica spends 700 of 1000 and its retry succeeds',
  async () => {
    const { accountId, read } = await fundedAccount();
    const keys = apps.map(() => randomUUID());
    const results = await Promise.all(
      apps.map((app, i) => withdraw(app, accountId, keys[i])),
    );
    expect(
      results.flatMap((r) => r.errors?.map((e) => e.message) ?? []),
    ).toEqual(['Insufficient funds']);
    const winner = results.findIndex((r) => r.data?.withdraw);
    expect(winner).toBeGreaterThanOrEqual(0);
    const state = await read();
    expect(state).toMatchObject({ balance: 300, available: 300 });
    const debit = state.transactions.find((t) => t.amount === -700);
    expect(debit).toBeDefined();
    const transaction = { id: debit?.id, currency: 'USD', amount: 700 };
    expect(results[winner].data?.withdraw).toEqual({
      transaction,
      replayed: false,
    });
    const retry = await withdraw(apps[1 - winner], accountId, keys[winner]);
    expect(retry.data?.withdraw).toEqual({ transaction, replayed: true });
    expect(await read()).toEqual(state);
  },
);

integration(
  'respects active holds and allows spending exactly the available amount',
  async () => {
    const { accountId, read } = await fundedAccount();
    await prisma.transaction.create({
      data: {
        accountFromId: accountId,
        amount: '4.00',
        status: 'HELD',
        createdAt: new Date(),
      },
    });
    const result = await withdraw(apps[0], accountId, randomUUID());
    expect(result.errors?.[0].message).toBe('Insufficient funds');
    expect(await read()).toMatchObject({ balance: 1000, available: 600 });
    const exact = await withdraw(apps[1], accountId, randomUUID(), 600);
    expect(exact.errors).toBeUndefined();
    expect(await read()).toMatchObject({ balance: 400, available: 0 });
  },
);
