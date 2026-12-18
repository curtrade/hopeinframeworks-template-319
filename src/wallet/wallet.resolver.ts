import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { WalletService } from './wallet.service.js';
import { DepositInput } from './wallet.inputs.js';
import { WalletPayload, WalletUser } from './wallet.types.js';

@Resolver(() => WalletUser)
export class WalletResolver {
  constructor(private readonly wallet: WalletService) {}

  @Query(() => WalletUser)
  user(
    @Args('name', { type: () => String }) name: string,
  ): Promise<WalletUser> {
    return this.wallet.findUser(name);
  }

  @Mutation(() => WalletPayload)
  deposit(@Args('input') input: DepositInput): Promise<WalletPayload> {
    return this.wallet.deposit(input);
  }
}
