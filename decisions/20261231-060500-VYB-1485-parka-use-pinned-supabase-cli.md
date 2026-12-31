---
ticket: VYB-1485
scope: parka
summary: Use pinned Supabase CLI in parka db scripts
why: pnpx supabase resolves the CLI outside the workspace pin
date: 2026-12-31
tags: [database, tooling]
---

- replaces `pnpx supabase` with `pnpm exec supabase` in all parka `db:*` scripts
  - runs the CLI from the workspace catalog pin (`supabase: 3.8.0`)
- same swap in `supabase/migration-checks/knowledge-backlog.sh`
- `apps/romantic-app` still uses `pnpx`, out of scope
