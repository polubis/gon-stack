---
ticket: VYB-1414
scope: repo
summary: E2E runs on push, not on commit
why: E2E is the slowest check; paying it on every commit is waste, once per push is enough
date: 2026-12-28
tags: [husky, e2e]
---

- New `.husky/pre-push`: `pnpm ci:e2e` only, failing test blocks push
- `ci:verify` and `ci:verify:dry` drop `test:e2e`; pre-commit hook file unchanged
  - only users were pre-commit and README
  - matches GitHub CI, which skips E2E
- Pre-push is the only automatic E2E gate
  - tests the working tree, not the pushed commits
- Local Supabase now needed before push; factory agent doc updated in `.nitpick/config.ts`
