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
