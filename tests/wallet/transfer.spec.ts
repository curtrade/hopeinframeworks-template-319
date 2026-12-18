import { randomUUID } from 'node:crypto';
import { expect, test } from '@jest/globals';
import { GraphQLSchemaHost } from '@nestjs/graphql';
import { graphql } from 'graphql';
import { apps, fundedAccount, integration, prisma } from './wallet.fixture.js';

function transfer(
  fromAccountId: number,
  toAccountId: number,
  amount = 250,
  idempotencyKey: string = randomUUID(),
  replica = 0,
) {
  return graphql({
    schema: apps[replica].get(GraphQLSchemaHost).schema,
    source: `mutation($input: TransferInput!) {
      transfer(input: $input) { transaction { id currency amount } replayed }
    }`,
    variableValues: {
      input: {
        fromAccountId,
        toAccountId,
        amount,
        currency: 'USD',
        idempotencyKey,
      },
    },
  });
}

test('rejects transfers to the same account', async () => {
  const result = await transfer(101, 101);
  expect(result.errors?.[0].message).toBe('Accounts must differ');
});

integration(
  'posts one movement and replays it on another replica',
  async () => {
    const from = await fundedAccount();
    const to = await fundedAccount(100);
    const key = randomUUID();
    const first = await transfer(from.accountId, to.accountId, 250, key);
    expect(first.errors).toBeUndefined();
    const retry = await transfer(from.accountId, to.accountId, 250, key, 1);
    const reverse = await transfer(to.accountId, from.accountId, 250, key);
    expect(reverse.errors?.[0].message).toBe('Idempotency key conflict');
    const rows = await prisma.transaction.findMany({
      where: { accountFromId: from.accountId, accountToId: to.accountId },
    });
    expect(rows).toHaveLength(1);
    const transaction = { id: rows[0].id, amount: 250, currency: 'USD' };
    expect(first.data?.transfer).toEqual({ transaction, replayed: false });
    expect(retry.data?.transfer).toEqual({ transaction, replayed: true });
    const debit = await from.read();
    const credit = await to.read();
    expect(debit.balance).toBe(750);
    expect(credit.balance).toBe(350);
    expect(debit.transactions).toContainEqual(
      expect.objectContaining({ ...transaction, amount: -250 }),
    );
    expect(credit.transactions).toContainEqual(
      expect.objectContaining(transaction),
    );
  },
);

integration('leaves both accounts unchanged on rejection', async () => {
  const from = await fundedAccount();
  const to = await fundedAccount(100);
  const euro = await fundedAccount(100, 'EUR');
  const read = () => Promise.all([from.read(), to.read(), euro.read()]);
  const before = await read();
  const excess = await transfer(from.accountId, to.accountId, 1001);
  expect(excess.errors?.[0].message).toBe('Insufficient funds');
  const mismatch = await transfer(from.accountId, euro.accountId);
  expect(mismatch.errors?.[0].message).toBe('Currency mismatch');
  expect(await read()).toEqual(before);
});

integration(
  'processes opposite transfers on independent replicas',
  async () => {
    const a = await fundedAccount();
    const b = await fundedAccount(100);
    const results = await Promise.all([
      transfer(a.accountId, b.accountId),
      transfer(b.accountId, a.accountId, 50, randomUUID(), 1),
    ]);
    for (const result of results) expect(result.errors).toBeUndefined();
    expect((await a.read()).balance).toBe(800);
    expect((await b.read()).balance).toBe(300);
  },
);

integration(
  'omits movements between own accounts from monthly totals',
  async () => {
    const from = await fundedAccount();
    const to = await prisma.account.create({
      data: { userId: from.userId, currency: 'USD' },
    });
    const before = await from.readUser();
    const result = await transfer(from.accountId, to.id);
    expect(result.errors).toBeUndefined();
    const after = await from.readUser();
    expect(after.accounts.map((account) => account.balance)).toEqual([
      750, 250,
    ]);
    expect(after.monthlyStats).toEqual(before.monthlyStats);
  },
);
