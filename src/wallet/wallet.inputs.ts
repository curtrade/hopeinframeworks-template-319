import { Field, InputType, Int } from '@nestjs/graphql';

@InputType()
export class DepositInput {
  @Field(() => Int)
  accountId!: number;

  @Field()
  currency!: string;

  @Field(() => Int, { description: 'Positive amount in integer minor units.' })
  amount!: number;

  @Field({
    description: 'Reuse this UUID only for retries of the same operation.',
  })
  idempotencyKey!: string;
}

@InputType()
export class WithdrawInput extends DepositInput {}
