---
ticket: VYB-1480
scope: parka
summary: Run parka pgTAP database tests in PR CI
why: Database tests, including row level security, ran in no hook or workflow
date: 2026-12-30
tags: [ci, testing]
---

- step lives in the e2e-parka job, which already starts local Supabase
  - runs before e2e, so tests see a fresh database and a failure shows early
- uses the installed CLI, `pnpm exec supabase`, not the unpinned `pnpx` of `db:test`
- knowledge backlog migration check left out
  - it guards one shipped migration, resets the database twice and takes about a minute
  - its script calls `pnpx`, so CI would run an unpinned CLI
