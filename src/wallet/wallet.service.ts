import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { monthlyStats } from './monthly-stats.js';
import { calculateAccount, calculateFunds } from './wallet.calculations.js';
import { Prisma, type Transaction } from '../generated/prisma/client.js';
import { fromMinorUnits, toMinorUnits } from './money.js';
import type {
  DepositInput,
  MovementInput,
  TransferInput,
  WithdrawInput,
} from './wallet.inputs.js';
import type { WalletPayload, WalletUser } from './wallet.types.js';

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  async findUser(name: string): Promise<WalletUser> {
    const [user, duplicate] = await this.prisma.user.findMany({
      where: { name },
      take: 2,
      include: {
        accounts: {
          orderBy: { id: 'asc' },
          include: { incoming: true, outgoing: true },
        },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    if (duplicate) throw new ConflictException('Ambiguous user name');

    return {
      name: user.name,
      accounts: user.accounts.map(calculateAccount),
      monthlyStats: monthlyStats(user.accounts),
    };
  }

  deposit(input: DepositInput): Promise<WalletPayload> {
    return this.postMovement(input, null, input.accountId);
  }

  withdraw(input: WithdrawInput): Promise<WalletPayload> {
    return this.postMovement(input, input.accountId, null);
  }

  transfer(input: TransferInput): Promise<WalletPayload> {
    if (input.fromAccountId === input.toAccountId) {
      throw new BadRequestException('Accounts must differ');
    }
    return this.postMovement(input, input.fromAccountId, input.toAccountId);
  }

  private async postMovement(
    { currency, amount, idempotencyKey }: MovementInput,
    accountFromId: number | null,
    accountToId: number | null,
  ): Promise<WalletPayload> {
    if (amount <= 0) throw new BadRequestException('Amount must be positive');
    if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(idempotencyKey)) {
      throw new BadRequestException('Invalid idempotency key');
    }

    const movement = {
      accountFromId,
      accountToId,
      amount: fromMinorUnits(amount),
    };
    const result = (row: Transaction, replayed: boolean): WalletPayload => {
      if (
        row.accountFromId !== movement.accountFromId ||
        row.accountToId !== movement.accountToId ||
        !row.amount.equals(movement.amount)
      ) {
        throw new ConflictException('Idempotency key conflict');
      }
      return {
        transaction: {
          id: row.id,
          currency,
          amount: toMinorUnits(row.amount),
          createdAt: row.createdAt,
        },
        replayed,
      };
    };

    const where = { idempotencyKey };
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const ids = [accountFromId, accountToId].filter((id) => id !== null);
          const accounts = await tx.$queryRaw<{ currency: string }[]>`
            SELECT currency FROM accounts
            WHERE id IN (${Prisma.join(ids)})
            ORDER BY id FOR UPDATE
          `;
          if (accounts.length !== ids.length) {
            throw new NotFoundException('Account not found');
          }
          if (accounts.some((account) => account.currency !== currency)) {
            throw new BadRequestException('Currency mismatch');
          }

          const previous = await tx.transaction.findUnique({ where });
          if (previous) return result(previous, true);

          if (accountFromId !== null) {
            // read the ledger after acquiring the lock to see committed debits
            const source = await tx.account.findUniqueOrThrow({
              where: { id: accountFromId },
              include: { incoming: true, outgoing: true },
            });
            if (calculateFunds(source).available.lt(movement.amount)) {
              throw new BadRequestException('Insufficient funds');
            }
          }

          const created = await tx.transaction.create({
            data: {
              ...movement,
              idempotencyKey,
              status: 'COMPLETED',
              createdAt: new Date(),
            },
          });
          return result(created, false);
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
      );
    } catch (error) {
      // concurrent requests for different accounts can race on the same key
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== 'P2002'
      )
        throw error;
      const winner = await this.prisma.transaction.findUnique({ where });
      if (!winner) throw error;
      return result(winner, true);
    }
  }
}
