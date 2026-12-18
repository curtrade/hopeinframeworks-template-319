---
name: prisma
description: Check generated client handling and forward-only database migrations.
---

# Prisma

- Generate the client in `src/generated/prisma` through the existing
  postinstall script. Keep generated files out of Git and the Docker build
  context. Install from the lockfile with the schema and config available.
- Keep schema and seed changes in new migrations under `prisma/migrations/`.
  Do not edit applied migrations or add an independent seed script.
- After importing explicit ids, check the first generated id for each table.
  Keep existing data and avoid moving an already advanced sequence backwards.
- Keep names non-unique. Index name, account ownership, transaction endpoints
  and parent references according to the actual queries.
- Use a unique nullable UUID key for transaction replay. Existing seed rows
  may lack keys. New mutations always require one.
