---
ticket: VYB-1538
scope: repo
summary: Harden parallel batch runs
why: "Batch worktrees had no git hooks, workers overloaded 4 cores and a CI env var broke unit tests"
date: 2027-01-01
tags: [worktree, factory, ci, docker]
---

- `worktree:setup` runs `scripts/worktree-setup.mjs`: copies `.worktreeinclude` files from the main checkout, installs git hooks, fails with the reason
  - husky writes the shared git config and, when it is locked, installs nothing and exits 0; reproduced, likely cause of the hookless worktrees
  - only `apps/parka/.env` is required; other env files are copied when the main checkout has them
- factory batch rules: at most 2-3 workers on 4 cores, full test runs under the shared lock, every temporary file in the worker's own directory
- new testing rule: test-only variables at CI job or step level; the local Supabase values stay workflow-wide because builds need them
- Docker did not start because the OOM killer (no swap) killed the systemd user manager; only root can restart it, so no repo change
- date hunt: every workspace unit test with the clock at 2028-02-29 found no other date-dependent test; the one failure mixed the moved clock with real file mtimes
