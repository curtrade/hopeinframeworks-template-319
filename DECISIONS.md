# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.


## Money type

Chosen: PostgreSQL `NUMERIC(20, 2)` and GraphQL `Int` in minor units.

I noticed that the seed includes credits of USD 0.10 and USD 0.20. Adding
them as JavaScript numbers can produce `0.30000000000000004` in a JSON
response. I chose PostgreSQL `NUMERIC(20, 2)` for storage and
`Prisma.Decimal` for calculations. The migration rejects values that
would require rounding.

I use integer minor units in GraphQL, so those two credits add up to
`30`. Clients can request the currency alongside the amount. The current
conversion assumes two decimal places, and each result must fit a signed
32-bit GraphQL `Int`, including balances and monthly totals.


## Primary keys and seed data

Chosen: `SERIAL` IDs with sequences aligned after seeding.

I kept the existing `SERIAL` columns. The seed supplies IDs explicitly,
so the sequences still start at 1. The first generated user or transaction
ID would collide with an existing row. The first account ID would be free
but below the seeded range.

I advanced each sequence to the largest stored ID only when it had not
already passed that value. This preserves existing references and avoids
reusing IDs on a database that has seen writes. On a fresh database the
next IDs were 11 for users, 1002 for accounts and 71 for transactions.


## Balance and available

Chosen: Completed credits minus debits, less open outgoing holds for available funds.

I saw that a hold and its settlement appear as separate rows. I calculate
the balance from completed credits minus completed debits. For available
funds, I also subtract open outgoing holds. A completed or failed child
linked by `parent_id` releases the entire hold. Failed rows never move
money, and incoming holds cannot be spent.

On Alice's account 101, transaction 5 settles hold 4. I deduct USD 45.67
once. Hold 22 is still open, so it reduces available funds by USD 300
while leaving the balance unchanged.


## Monthly stats

Chosen: Completed external movements grouped by UTC month and currency.

I chose UTC calendar months because the seed mixes time zones.
Transaction 11 occurred at 23:30 on January 31 at UTC−05:00, which puts
it in February in UTC.

I group completed movements by month and currency. I count each external
movement once and report income and expense as positive totals. I use
the direction and posting date of each refund or chargeback so a later
reversal leaves the earlier month's figures intact.

I exclude transfers between the user's own accounts. Transaction 6 moves
USD 1,000 between Alice's accounts 101 and 102 without changing her total
funds. I expose `currency` on each monthly group because adding USD, EUR
and GBP would require an exchange rate. Clients should request this field
to distinguish groups for the same month.


## Mutations and concurrency

Chosen: `READ COMMITTED`, ordered row locks and unique idempotency keys.

I saw that two replicas could both read 1,000 available and each approve
a withdrawal of 700. I use a PostgreSQL `READ COMMITTED` transaction and
lock the account rows with `SELECT FOR UPDATE`. For transfers I lock both
accounts in ascending ID order so opposite transfers acquire the locks
in the same order. Unrelated accounts can still be processed in parallel.

I read the ledger in a separate statement after acquiring the locks. The
second withdrawal then sees the committed balance of 300 and fails.
A transfer creates one completed row shared by both account histories.

I check the UUID before checking funds so a retry can return the original
result even after the balance has fallen. A unique index also covers
requests that lock different accounts. If they race on the same key, I
read the winning row after rollback and reject conflicting parameters.


## Nested data in GraphQL

Chosen: Prisma nested includes for accounts and transaction history.

I chose one Prisma `findMany` call with nested includes. I request up to
two exact name matches because names can repeat. That lets me report an
ambiguous name instead of silently selecting the first wallet.

For Alice, the query issued four SELECTs, one for users, one for accounts
and one for each direction of the transaction history. Omitting
`transactions` from the GraphQL selection produced the same four reads.
I use the same rows to compute balances and monthly totals in TypeScript.
This keeps the query count small for the seed data, but memory use grows
with the full history. For larger wallets I would aggregate in PostgreSQL
and paginate the history.


## Database initialization

Chosen: One `prisma migrate deploy` service before application startup.

I chose a single `migrate` service because both application replicas
share one database. Compose waits for PostgreSQL to become healthy, runs
`prisma migrate deploy` and starts both replicas only after the command
exits successfully. This keeps database access out of the image build.

The migration command can run again on a later startup. Prisma tracks
applied migrations and skips them on subsequent runs. For deployments
outside Compose I would run one migration job per release and gate the
application rollout on its success.


## Dockerfile

Chosen: Multi-stage build with a non-root Node 22 Alpine runtime.

I split the image build into dependency, build and production stages.
The migration service uses the dependency stage because it needs the
Prisma CLI and migration files. The builder compiles NestJS and prunes
development dependencies.

I chose Node 22 Alpine with OpenSSL for the runtime. I copy the compiled
application, production dependencies and `package.json` for ES modules,
then run Node as the unprivileged `node` user. This keeps the compiler
and Prisma CLI out of the application image.

Docker reported 166,936,221 bytes (159.2 MiB) for the application image.
In one local Compose run, the two replicas passed their first GraphQL
health checks 5.08 and 5.12 seconds after their containers started.
These timings exclude the image build and database initialization.


## Template conventions

Chosen: One NestJS application with two replicas behind nginx.

I kept strict TypeScript, code-first GraphQL, Prisma migrations and Jest
specs under `tests/`. They fit the existing stack and let me test wallet
calculations independently of the API.

I dropped the requirements for a monorepo, TCP services and CQRS. I plan
to keep the wallet in one `WalletModule`. Transfers fit in one database
transaction, and monthly reports read the same ledger.

I changed the money rules to use `NUMERIC` and `Prisma.Decimal` for exact
calculations. I kept GraphQL integers and chose minor units with an
explicit currency. I also ruled out in-memory locks and balance caching.
Two replicas can each approve a withdrawal against the same balance.
I plan to lock the account row in PostgreSQL before checking funds.

For the small seed dataset, I kept the plan to load incoming and outgoing
transactions with Prisma and calculate totals in TypeScript. This reads
the full history even when the client only asks for a balance. I'd move
totals into SQL if histories grew large. I also plan to reject ambiguous
names because the schema allows duplicates.

I chose a multi-stage `Dockerfile` to keep build tools out of the runtime
image. I moved migrations into a separate service in `docker-compose.yml`
so both replicas start with the same schema and neither needs the Prisma
CLI. I kept Make on the host. I kept port 3000 because nginx and the
health checks already use it.
I left Prisma Client out of Git because `npm ci` generates it from the
schema using the versions in the lockfile.

I made the `Changelog:` trailer optional because this repository has no
GitLab job that uses it. I also updated the agent guidelines to cover
repository exploration, architecture discussions, code review and
documentation, while keeping responsibility for design decisions with me.


## What I delegated

Chosen: Future agent scope limited to repository exploration, architecture advice, code review and documentation.

I use the agent to explore the repository, compare architectural options, generate tests,
review my code and draft documentation. I make the design decisions and
decide which changes to merge.
