# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.


## Money type

Chosen: `amount` is `Float` / `DOUBLE PRECISION`.

<!-- OWNER: which type you store and return amounts as, and why; what the
README output would look like with the other option -->


## Primary keys and seed data

Chosen: `SERIAL` ids.

<!-- OWNER: what happens on the first insert after the seed, and how you
handled it -->


## Balance and available

Chosen: _not decided yet_

<!-- OWNER: which transactions count towards balance and towards available
(statuses, holds, parent_id), with an example from the data -->


## Monthly stats

Chosen: _not decided yet_

<!-- OWNER: how months are cut (time zone), what counts as income and
expense (own-account transfers, refunds, chargebacks), and what you do about
accounts in different currencies -->


## Mutations and concurrency

Chosen: _not decided yet_

<!-- OWNER: what stops two concurrent withdrawals or transfers from
overdrawing an account when the app runs in two replicas -->


## Nested data in GraphQL

Chosen: _not decided yet_

<!-- OWNER: how user -> accounts -> transactions / monthlyStats are loaded,
and what queries hit the database for the README query (without
transactions) -->


## Database initialization

Chosen: _not decided yet_

<!-- OWNER: how and where migrations run, what happens when two replicas
start at the same time, and how you would make them run exactly once -->


## Dockerfile

Chosen: _not decided yet_

<!-- OWNER: what ends up in the final image and why; its size and start
time -->


## Template conventions

Chosen: I adapted `.claude/skills/` to run two replicas of one NestJS app.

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

Chosen: _not decided yet_

<!-- OWNER: what you wrote or decided yourself, what you delegated to a
tool, and how you checked the result -->
