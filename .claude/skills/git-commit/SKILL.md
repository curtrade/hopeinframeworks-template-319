---
name: git-commit
description: Review commit scope, subjects and verification.
---

# Commits

- Keep each commit focused on one logical change. Separate unrelated formatting.
- Write a short English subject in the imperative, starting with a capital
  letter and ending without a period. Use at most 72 characters.
- An optional body explains why. Wrap it at 72 characters.
- A `Changelog:` trailer is optional. Keep existing commit history intact.
- Run `npm run lint` and `npm test` successfully before committing.
