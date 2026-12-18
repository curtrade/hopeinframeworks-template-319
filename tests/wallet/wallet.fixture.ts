import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, test } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { WalletService } from '../../src/wallet/wallet.service.js';

const database = process.env.TEST_DATABASE_URL;
export const integration: typeof test.skip = database ? test : test.skip;
export const apps: INestApplication[] = [];
const users: number[] = [];
export let prisma: PrismaService;

beforeAll(async () => {
  if (database) process.env.DATABASE_URL = database;
  for (let i = 0; i < (database ? 2 : 1); i++) {
    const app = await NestFactory.create(AppModule, {
      logger: false,
      abortOnError: false,
    });
    apps.push(app);
    await app.init();
  }
  prisma = apps[0].get(PrismaService);
});

afterAll(async () => {
  try {
    if (users.length) {
      const userId = { in: users };
      await prisma.transaction.deleteMany({
        where: { OR: [{ accountFrom: { userId } }, { accountTo: { userId } }] },
      });
      await prisma.account.deleteMany({ where: { userId } });
      await prisma.user.deleteMany({ where: { id: userId } });
    }
  } finally {
    await Promise.all(apps.map((app) => app.close()));
  }
});

export async function fundedAccount(amount = 1000, currency = 'USD') {
  const user = await prisma.user.create({
    data: { name: randomUUID(), accounts: { create: { currency } } },
    include: { accounts: true },
  });
  users.push(user.id);
  const accountId = user.accounts[0].id;
  const wallet = apps[0].get(WalletService);
  await wallet.deposit({
    accountId,
    currency,
    amount,
    idempotencyKey: randomUUID(),
  });
  return {
    userId: user.id,
    readUser: () => wallet.findUser(user.name),
    accountId,
    read: async () => (await wallet.findUser(user.name)).accounts[0],
  };
}
