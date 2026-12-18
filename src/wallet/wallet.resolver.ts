import { Args, Query, Resolver } from '@nestjs/graphql';
import { WalletService } from './wallet.service.js';
import { WalletUser } from './wallet.types.js';

@Resolver(() => WalletUser)
export class WalletResolver {
  constructor(private readonly wallet: WalletService) {}

  @Query(() => WalletUser)
  user(
    @Args('name', { type: () => String }) name: string,
  ): Promise<WalletUser> {
    return this.wallet.findUser(name);
  }
}
