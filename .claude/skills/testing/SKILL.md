---
name: testing
description: Review Jest configuration and tests for wallet calculations and operations.
---

# Testing

- Use Jest via `npm test`. In package.json set Jest's `rootDir` to `.` and
  `roots` to `["<rootDir>/tests"]`. Mirror src under tests, for example
  `tests/wallet/wallet.calculations.spec.ts`.
- Prioritize exact minor-unit conversions, overflow, open and closed holds,
  refunds, internal transfers, currency grouping and UTC month boundaries.
- Check concurrent debits and duplicate requests against real PostgreSQL
  with independent connections. A mocked unit test cannot verify row locks.
  Use isolated data. These checks may be manual for this exercise.
- Run `npm run lint` and `npm test` before committing. Report any missing or
  failing checks.
