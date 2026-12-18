import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { WalletService } from './wallet.service.js';
import { DepositInput, TransferInput, WithdrawInput } from './wallet.inputs.js';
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

  @Mutation(() => WalletPayload)
  withdraw(@Args('input') input: WithdrawInput): Promise<WalletPayload> {
    return this.wallet.withdraw(input);
  }

  @Mutation(() => WalletPayload)
  transfer(@Args('input') input: TransferInput): Promise<WalletPayload> {
    return this.wallet.transfer(input);
  }
}
