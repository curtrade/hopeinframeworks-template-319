---
name: wallet
description: Check money, ledger semantics, idempotency and concurrent access across replicas.
---

# Wallet

## Money

- Use PostgreSQL NUMERIC and Prisma.Decimal in major units. Accept at most
  two decimal places for the supported currencies (USD, EUR and GBP).
- Exchange integer minor units through GraphQL. Use decimal arithmetic for
  conversions. Check integrality and range before converting to a JS number.
- Require a positive mutation amount and a matching currency. Account
  currencies are immutable. Reject cross-currency and same-account transfers.
  Transfers between distinct accounts of the same user are allowed.

## Ledger

- Derive balances from completed credits minus completed debits. Subtract
  active outgoing holds to get available funds. An incoming hold adds nothing.
- A completed or failed child closes the entire parent hold, even if the
  completed amount is smaller. A failed row never moves funds.
- Show all statuses in account history, with signed amounts from that
  account's perspective. Sort by creation time, then id, both descending.
- Group completed external movements by UTC month and currency. Count each
  once. Exclude transfers between accounts of the same owner. Treat refunds
  and reversals by their actual direction and posting date.

## Mutations

- Use one READ COMMITTED transaction per operation. Lock the affected
  account rows with SELECT FOR UPDATE in ascending id order on every write.
  Use the transaction client throughout. Read available funds in a separate
  statement after taking the locks. Only debits require sufficient funds.
- Require a UUID idempotency key for new operations. Enforce uniqueness in
  PostgreSQL. Check for a replay before rejecting a debit for lack of funds.
  Return the original transaction for matching parameters and reject key
  reuse with different parameters. Handle concurrent inserts of the same
  key, including requests that lock different accounts.
- Keep coordination in PostgreSQL. Process-local locks and cached balances
  cannot provide a shared view across replicas.
