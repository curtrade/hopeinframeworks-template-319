import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { monthlyStats } from './monthly-stats.js';
import { calculateAccount } from './wallet.calculations.js';
import type { WalletUser } from './wallet.types.js';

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
}
