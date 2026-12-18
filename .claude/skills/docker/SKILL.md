---
name: docker
description: Review the Docker build, Compose startup order and replica health checks.
---

# Docker

- Use Node.js 22 Alpine with OpenSSL and separate dependencies, builder and
  production stages. Copy the Prisma schema and config before npm ci.
- Compile before pruning development dependencies. Run the compiled app as
  the node user. Keep make on the host and local build artifacts out of the image.
- Wait for PostgreSQL readiness. Run prisma migrate deploy in one Compose
  service using the dependencies stage. Start both replicas only after it
  exits successfully. A successful migration must not stop the stack.
- Check GraphQL ping on both replicas before starting nginx. Use the app's
  17s interval, 5s timeout and three retries. Keep database readiness separate.
- Share PostgreSQL across replicas. Do not assume nginx pins clients to one
  replica. Use a disposable volume for clean-start checks.
