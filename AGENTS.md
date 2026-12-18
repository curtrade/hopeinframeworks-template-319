# Agent guide

Use the agent for repository exploration, architecture assistance, code
review and documentation generation. Keep proposed changes distinct from
verified behavior.

Project conventions live in `.claude/skills/*/SKILL.md`, one file per area
(architecture, wallet domain, Prisma, NestJS, GraphQL, Docker, testing,
commits, decisions). Before changing code in an area, read the matching
skill and follow it, so the codebase stays consistent no matter who or what
wrote a given part.

- TypeScript strict mode, no `any`.
- Code, comments and docs in English. Keep code comments short and lowercase.
- `npm run lint` and `npm test` must pass before a commit.
- The owner makes design decisions. Record confirmed choices in
  `DECISIONS.md` as requested, following the `decisions` skill.
