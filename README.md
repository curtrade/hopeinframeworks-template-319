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

### Query.user on the seed data

Run this query at `http://localhost:3000/graphql`. Replace `"Alice"` with
`"Bob"` or `"Charlie"` to reproduce the other responses. All three examples
use a fresh database before any mutations.

```graphql
query {
  result: user(name: "Alice") {
    name
    accounts {
      id
      currency
      units
      balance
      available
      transactions { amount createdAt }
    }
    monthlyStats { currency month income expense count }
  }
}
```

The alias `result` places the user under `data.result`. Account IDs distinguish
accounts in the same currency. Each monthly total covers one currency.

<details>
<summary>Alice</summary>

```json
{
  "data": {
    "result": {
      "name": "Alice",
      "accounts": [
        {
          "id": 101,
          "currency": "USD",
          "units": "cents",
          "balance": 572368,
          "available": 542368,
          "transactions": [
            {
              "amount": -997,
              "createdAt": "2026-12-01T08:00:00.000Z"
            },
            {
              "amount": 20000,
              "createdAt": "2026-04-01T12:00:00.000Z"
            },
            {
              "amount": 50000,
              "createdAt": "2026-03-20T12:00:00.000Z"
            },
            {
              "amount": 250010,
              "createdAt": "2026-03-12T09:00:00.000Z"
            },
            {
              "amount": 100000,
              "createdAt": "2026-03-10T10:00:00.000Z"
            },
            {
              "amount": -2500,
              "createdAt": "2026-03-09T10:00:00.000Z"
            },
            {
              "amount": -2500,
              "createdAt": "2026-03-08T10:00:00.000Z"
            },
            {
              "amount": -6450,
              "createdAt": "2026-03-07T10:00:00.000Z"
            },
            {
              "amount": -8000,
              "createdAt": "2026-03-06T10:00:00.000Z"
            },
            {
              "amount": -30000,
              "createdAt": "2026-03-05T10:00:00.000Z"
            },
            {
              "amount": 10000,
              "createdAt": "2026-02-28T22:00:00.000Z"
            },
            {
              "amount": -110000,
              "createdAt": "2026-02-20T12:00:00.000Z"
            },
            {
              "amount": 7525,
              "createdAt": "2026-02-15T10:00:00.000Z"
            },
            {
              "amount": -15000,
              "createdAt": "2026-02-14T10:00:00.000Z"
            },
            {
              "amount": -3333,
              "createdAt": "2026-02-12T10:00:00.000Z"
            },
            {
              "amount": -3333,
              "createdAt": "2026-02-11T10:00:00.000Z"
            },
            {
              "amount": -3333,
              "createdAt": "2026-02-10T10:00:00.000Z"
            },
            {
              "amount": 4999,
              "createdAt": "2026-02-03T11:00:00.000Z"
            },
            {
              "amount": -1234,
              "createdAt": "2026-02-01T04:30:00.000Z"
            },
            {
              "amount": 30,
              "createdAt": "2026-02-01T00:00:00.000Z"
            },
            {
              "amount": -2000,
              "createdAt": "2026-01-31T23:59:59.999Z"
            },
            {
              "amount": 5000,
              "createdAt": "2026-01-25T11:00:00.000Z"
            },
            {
              "amount": -19999,
              "createdAt": "2026-01-20T14:00:00.000Z"
            },
            {
              "amount": 250010,
              "createdAt": "2026-01-15T09:00:00.000Z"
            },
            {
              "amount": -100000,
              "createdAt": "2026-01-10T12:00:00.000Z"
            },
            {
              "amount": -4567,
              "createdAt": "2026-01-06T03:00:00.000Z"
            },
            {
              "amount": -4567,
              "createdAt": "2026-01-05T18:00:00.000Z"
            },
            {
              "amount": 20,
              "createdAt": "2026-01-02T10:05:00.000Z"
            },
            {
              "amount": 10,
              "createdAt": "2026-01-02T10:00:00.000Z"
            },
            {
              "amount": 250010,
              "createdAt": "2025-12-15T09:00:00.000Z"
            }
          ]
        },
        {
          "id": 102,
          "currency": "USD",
          "units": "cents",
          "balance": 50123,
          "available": 30123,
          "transactions": [
            {
              "amount": -20000,
              "createdAt": "2026-04-01T12:00:00.000Z"
            },
            {
              "amount": -50000,
              "createdAt": "2026-03-20T12:00:00.000Z"
            },
            {
              "amount": 123,
              "createdAt": "2026-02-01T00:00:01.000Z"
            },
            {
              "amount": 100000,
              "createdAt": "2026-01-10T12:00:00.000Z"
            }
          ]
        },
        {
          "id": 103,
          "currency": "EUR",
          "units": "cents",
          "balance": 97262,
          "available": 97262,
          "transactions": [
            {
              "amount": -50000,
              "createdAt": "2026-04-02T10:00:00.000Z"
            },
            {
              "amount": -10,
              "createdAt": "2026-03-26T10:00:00.000Z"
            },
            {
              "amount": 70,
              "createdAt": "2026-03-25T10:00:00.000Z"
            },
            {
              "amount": 1999,
              "createdAt": "2026-03-03T10:00:00.000Z"
            },
            {
              "amount": -1999,
              "createdAt": "2026-02-24T10:00:00.000Z"
            },
            {
              "amount": -1999,
              "createdAt": "2026-02-23T10:00:00.000Z"
            },
            {
              "amount": -1999,
              "createdAt": "2026-02-22T10:00:00.000Z"
            },
            {
              "amount": 101200,
              "createdAt": "2026-02-20T12:00:00.000Z"
            }
          ]
        },
        {
          "id": 104,
          "currency": "GBP",
          "units": "cents",
          "balance": 0,
          "available": 0,
          "transactions": []
        }
      ],
      "monthlyStats": [
        {
          "currency": "USD",
          "month": "2026-12",
          "income": 0,
          "expense": 997,
          "count": 1
        },
        {
          "currency": "EUR",
          "month": "2026-03",
          "income": 2069,
          "expense": 10,
          "count": 3
        },
        {
          "currency": "USD",
          "month": "2026-03",
          "income": 250010,
          "expense": 6450,
          "count": 2
        },
        {
          "currency": "EUR",
          "month": "2026-02",
          "income": 101200,
          "expense": 5997,
          "count": 4
        },
        {
          "currency": "USD",
          "month": "2026-02",
          "income": 22677,
          "expense": 121233,
          "count": 10
        },
        {
          "currency": "USD",
          "month": "2026-01",
          "income": 255040,
          "expense": 26566,
          "count": 7
        },
        {
          "currency": "USD",
          "month": "2025-12",
          "income": 250010,
          "expense": 0,
          "count": 1
        }
      ]
    }
  }
}
```

</details>

<details>
<summary>Bob</summary>

```json
{
  "data": {
    "result": {
      "name": "Bob",
      "accounts": [
        {
          "id": 201,
          "currency": "USD",
          "units": "cents",
          "balance": 62057,
          "available": 56057,
          "transactions": [
            {
              "amount": -40000,
              "createdAt": "2026-04-20T10:00:00.000Z"
            },
            {
              "amount": 40000,
              "createdAt": "2026-04-05T10:00:00.000Z"
            },
            {
              "amount": 1000,
              "createdAt": "2026-03-19T10:00:00.000Z"
            },
            {
              "amount": -6000,
              "createdAt": "2026-03-18T10:00:00.000Z"
            },
            {
              "amount": -10,
              "createdAt": "2026-03-17T10:00:00.000Z"
            },
            {
              "amount": -10,
              "createdAt": "2026-03-16T10:00:00.000Z"
            },
            {
              "amount": -10,
              "createdAt": "2026-03-15T10:00:00.000Z"
            },
            {
              "amount": -40000,
              "createdAt": "2026-03-10T10:00:00.000Z"
            },
            {
              "amount": -8888,
              "createdAt": "2026-03-01T07:59:59.999Z"
            },
            {
              "amount": -50000,
              "createdAt": "2026-02-18T12:00:00.000Z"
            },
            {
              "amount": -7525,
              "createdAt": "2026-02-15T10:00:00.000Z"
            },
            {
              "amount": 15000,
              "createdAt": "2026-02-14T10:00:00.000Z"
            },
            {
              "amount": 12500,
              "createdAt": "2026-02-02T10:00:00.000Z"
            },
            {
              "amount": -25000,
              "createdAt": "2026-01-20T10:00:00.000Z"
            },
            {
              "amount": 180000,
              "createdAt": "2026-01-15T09:00:00.000Z"
            }
          ]
        },
        {
          "id": 202,
          "currency": "EUR",
          "units": "cents",
          "balance": 30940,
          "available": 30940,
          "transactions": [
            {
              "amount": 10,
              "createdAt": "2026-03-26T10:00:00.000Z"
            },
            {
              "amount": -70,
              "createdAt": "2026-03-25T10:00:00.000Z"
            },
            {
              "amount": 5000,
              "createdAt": "2026-03-01T10:00:00.000Z"
            },
            {
              "amount": -20000,
              "createdAt": "2026-02-19T10:00:00.000Z"
            },
            {
              "amount": 46000,
              "createdAt": "2026-02-18T12:00:00.000Z"
            }
          ]
        },
        {
          "id": 203,
          "currency": "EUR",
          "units": "cents",
          "balance": 15000,
          "available": 11667,
          "transactions": [
            {
              "amount": 10000,
              "createdAt": "2026-03-04T10:00:00.000Z"
            },
            {
              "amount": -3333,
              "createdAt": "2026-03-02T10:00:00.000Z"
            },
            {
              "amount": -5000,
              "createdAt": "2026-03-01T10:00:00.000Z"
            },
            {
              "amount": 20000,
              "createdAt": "2026-02-19T10:00:00.000Z"
            }
          ]
        }
      ],
      "monthlyStats": [
        {
          "currency": "USD",
          "month": "2026-04",
          "income": 40000,
          "expense": 40000,
          "count": 2
        },
        {
          "currency": "EUR",
          "month": "2026-03",
          "income": 10,
          "expense": 70,
          "count": 2
        },
        {
          "currency": "USD",
          "month": "2026-03",
          "income": 1000,
          "expense": 48918,
          "count": 6
        },
        {
          "currency": "EUR",
          "month": "2026-02",
          "income": 46000,
          "expense": 0,
          "count": 1
        },
        {
          "currency": "USD",
          "month": "2026-02",
          "income": 12500,
          "expense": 57525,
          "count": 3
        },
        {
          "currency": "USD",
          "month": "2026-01",
          "income": 180000,
          "expense": 25000,
          "count": 2
        }
      ]
    }
  }
}
```

</details>

<details>
<summary>Charlie</summary>

```json
{
  "data": {
    "result": {
      "name": "Charlie",
      "accounts": [
        {
          "id": 301,
          "currency": "USD",
          "units": "cents",
          "balance": 104723,
          "available": 104723,
          "transactions": [
            {
              "amount": -500000,
              "createdAt": "2026-03-03T10:00:00.000Z"
            },
            {
              "amount": 12000,
              "createdAt": "2026-03-02T10:00:00.000Z"
            },
            {
              "amount": -12000,
              "createdAt": "2026-02-06T10:00:00.000Z"
            },
            {
              "amount": -12000,
              "createdAt": "2026-02-05T10:00:00.000Z"
            },
            {
              "amount": -12500,
              "createdAt": "2026-02-02T10:00:00.000Z"
            },
            {
              "amount": -7777,
              "createdAt": "2026-01-22T10:00:00.000Z"
            },
            {
              "amount": 25000,
              "createdAt": "2026-01-20T10:00:00.000Z"
            },
            {
              "amount": 100000,
              "createdAt": "2026-01-01T01:00:00.000Z"
            }
          ]
        },
        {
          "id": 302,
          "currency": "GBP",
          "units": "cents",
          "balance": 0,
          "available": 0,
          "transactions": [
            {
              "amount": 30000,
              "createdAt": "2026-03-05T10:00:00.000Z"
            },
            {
              "amount": 30000,
              "createdAt": "2026-03-04T10:00:00.000Z"
            }
          ]
        }
      ],
      "monthlyStats": [
        {
          "currency": "USD",
          "month": "2026-03",
          "income": 12000,
          "expense": 0,
          "count": 1
        },
        {
          "currency": "USD",
          "month": "2026-02",
          "income": 0,
          "expense": 24500,
          "count": 2
        },
        {
          "currency": "USD",
          "month": "2026-01",
          "income": 125000,
          "expense": 7777,
          "count": 3
        }
      ]
    }
  }
}
```

</details>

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
