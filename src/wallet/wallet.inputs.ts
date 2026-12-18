import { Field, InputType, Int } from '@nestjs/graphql';

@InputType({ isAbstract: true })
export abstract class MovementInput {
  @Field()
  currency!: string;

  @Field(() => Int, { description: 'Positive amount in integer minor units.' })
  amount!: number;

  @Field({
    description: 'Reuse this UUID only for retries of the same operation.',
  })
  idempotencyKey!: string;
}

@InputType({ isAbstract: true })
abstract class AccountInput extends MovementInput {
  @Field(() => Int)
  accountId!: number;
}

@InputType()
export class DepositInput extends AccountInput {}

@InputType()
export class WithdrawInput extends AccountInput {}

@InputType()
export class TransferInput extends MovementInput {
  @Field(() => Int)
  fromAccountId!: number;

  @Field(() => Int)
  toAccountId!: number;
}
