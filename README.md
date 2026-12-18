Wallet
======

Backend for a wallet: NestJS + Prisma + GraphQL + Docker.

The full task description is provided separately. You are responsible for
everything in your final repository, including what came with this template.

Before submitting, answer every `<!-- OWNER: ... -->` block in
[`DECISIONS.md`](DECISIONS.md) yourself, in your own words.


## Getting started

```bash
make up     # docker compose up (database + app replicas behind nginx)
make down   # stop and remove containers and volumes
```

## Wallet query

`user(name: ...)` matches names exactly, including case. It reports a missing
user and an ambiguous name separately. All monetary fields use integer minor
units (USD 12.34 is 1234). Monthly totals are grouped by UTC month and
currency.

The resolver loads both incoming and outgoing transactions to calculate
balances and monthly totals. On the seed data, requesting Alice's balances
alone issued the same four SELECTs as the full query (users, accounts and
two transaction reads). Omitting history reduces the response size but
still loads the full history into memory.

## Deposits

Run `npx prisma generate` after switching branches with schema changes.
With Docker running, `sh tests/postgres.sh deposit.spec.ts` applies migrations
to a temporary PostgreSQL instance, runs the deposit tests and removes the
container. Without `TEST_DATABASE_URL`, Jest skips database integration tests.

```graphql
mutation {
  deposit(input: {
    accountId: 101
    currency: "USD"
    amount: 125
    idempotencyKey: "82784aaa-77d1-46af-8ae9-08450a51fc08"
  }) {
    transaction { id currency amount createdAt }
    replayed
  }
}
```

This credits USD 1.25. Reuse the UUID when retrying the same deposit.
A retry returns the original transaction with `replayed: true`. Changing
the amount or target account requires a new UUID.
