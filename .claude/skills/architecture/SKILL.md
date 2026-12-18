---
name: architecture
description: Review the boundaries of the NestJS application and its wallet module.
---

# Architecture

- Run two replicas of the same NestJS application behind nginx. Both use
  the same PostgreSQL database.
- Keep one WalletModule under `src/wallet/`. Let the resolver handle GraphQL
  input and output, the service coordinate Prisma queries and transactions,
  and pure functions calculate balances and monthly totals.
- Reuse PrismaModule. Keep the API types and inputs in the wallet module.
- Keep transfers inside one database transaction. The current scope does
  not require a monorepo, TCP services, shared message contracts or CQRS.
