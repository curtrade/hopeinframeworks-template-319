---
name: nestjs
description: Check NestJS bootstrap, dependency injection and shutdown behavior.
---

# NestJS

- Use `process.env.PORT ?? 3000`. Keep the internal port consistent across
  NestJS, the Dockerfile, the health check and nginx.
- Enable shutdown hooks so Prisma can disconnect on termination.
- Log the listening URL after startup. Keep credentials out of logs.
- Use strict TypeScript, constructor injection and built-in NestJS exceptions
  for input and domain errors. Keep database details out of public errors.
