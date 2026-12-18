import { Field, GraphQLISODateTime, Int, ObjectType } from '@nestjs/graphql';

const money = { description: 'Amount in integer minor units of the currency.' };

@ObjectType()
export class WalletTransaction {
  @Field(() => Int)
  id!: number;

  @Field()
  currency!: string;

  @Field(() => Int, money)
  amount!: number;

  @Field(() => GraphQLISODateTime)
  createdAt!: Date;
}

@ObjectType()
export class WalletAccount {
  @Field(() => Int)
  id!: number;

  @Field()
  currency!: string;

  @Field()
  units!: string;

  @Field(() => Int, money)
  balance!: number;

  @Field(() => Int, money)
  available!: number;

  @Field(() => [WalletTransaction])
  transactions!: WalletTransaction[];
}

@ObjectType()
export class MonthlyStats {
  @Field({ description: 'UTC month in YYYY-MM format.' })
  month!: string;

  @Field()
  currency!: string;

  @Field(() => Int, money)
  income!: number;

  @Field(() => Int, money)
  expense!: number;

  @Field(() => Int)
  count!: number;
}

@ObjectType()
export class WalletUser {
  @Field()
  name!: string;

  @Field(() => [WalletAccount])
  accounts!: WalletAccount[];

  @Field(() => [MonthlyStats])
  monthlyStats!: MonthlyStats[];
}

@ObjectType()
export class WalletPayload {
  @Field(() => WalletTransaction)
  transaction!: WalletTransaction;

  @Field()
  replayed!: boolean;
}
