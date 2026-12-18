---
name: nestjs-graphql
description: Review the code-first GraphQL contract and Prisma read path.
---

# GraphQL

## Contract

- Use NestJS with Apollo and a code-first schema. Set
  `buildSchemaOptions.numberScalarMode` to `'integer'`. Specify types
  explicitly for arrays, enums, dates and other ambiguous fields.
- Use GraphQL Int for integer minor units in amount, balance, available,
  income and expense. For example, USD 12.34 is 1234. Document the unit in
  field descriptions and the README. The scalar setting does not convert units.
- Check the signed 32-bit range (-2147483648 to 2147483647) for every field,
  including aggregates. Report overflow explicitly. Never round or truncate.
  Revisit the scalar before supporting larger amounts.
- Keep the original user query valid. Expose currency on accounts, monthly
  stats and transactions. Include currency in each mutation input. Derive
  the transaction currency from its account. Return a positive amount in a
  mutation payload and signed amounts in account history.
- Deposit, withdraw and transfer return a transaction and a replayed flag.

## Read path

- Match user names exactly, including case. Detect a second match instead
  of choosing an arbitrary user. Distinguish missing and ambiguous names.
- Use Prisma include for accounts and both incoming and outgoing transactions.
  Compute the result in TypeScript. No per-account field resolvers or
  DataLoader are needed for this bounded exercise.
- Loading full histories also loads unrequested rows. Document this cost.
  Verify the SQL issued with and without transactions selected. One Prisma
  call can execute several statements.
