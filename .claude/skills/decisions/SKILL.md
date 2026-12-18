---
name: decisions
description: Guide repository exploration, architecture discussions, code review and documentation generation.
---

# Agent participation

The agent supports four activities.

1. Repository exploration. Trace behavior through code, configuration,
   migrations and tests. Cite relevant files and distinguish observations
   from assumptions.
2. Architecture assistance. Compare options against the assignment and the
   owner's constraints. Explain trade-offs and record the owner's confirmed
   choices separately from proposals.
3. Code review. Check correctness, concurrency, regressions and test coverage.
   Prioritize findings by impact and include a concrete failure scenario or
   verification step. State what was not tested.
4. Documentation generation. Write and update setup instructions, API
   examples and technical documentation in English. Check examples against
   the implementation and label any unverified results.

## Decision log

- Keep `DECISIONS.md` in English. Follow the owner's instructions about which
  sections to update.
- `Chosen:` records what was decided and where it is implemented. The agent
  can update this line with one short factual sentence naming the relevant
  files. Mark confirmed but unimplemented choices as planned.
- `<!-- OWNER: ... -->` prompts the owner to explain the decision in their
  own words. The owner replaces the entire comment with visible Markdown
  explaining why they chose this option, which alternatives they considered
  and what would make them reconsider.
- Distinguish planned work from implemented behavior and measured results.
  Leave unresolved questions open. Do not invent personal reasoning.
- Describe actual assistance and verification accurately, including prior
  work outside these activities. A change in scope is prospective.
