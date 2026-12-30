---
ticket: VYB-1479
scope: repo
summary: Commit hook runs format, lint and types only
why: Pre-commit ran tests and builds that PR CI runs again, costing minutes per parka commit
date: 2026-12-30
tags: [ci, hooks]
---

- `ci:affected` (the hook step) builds `packages/*`, then runs sync, lint and check-types of touched workspaces with `--only`
- No unit tests and no app build on commit, type check passes on a cold tree without either
- PR CI is unchanged: `ci:verify` runs format, lint, types, tests and build of everything
- Rejected: removing `build` from `check-types` in `turbo.json`
  - Deploy workflows run `check-types` and would stop building the app before the parka DB migration
- `--only` drops task dependencies, so the script orders package build, sync and checks itself
- Accepted gap: a failing test or app build now shows on the PR, not at commit time
