---
ticket: VYB-1492
scope: repo
summary: romantic-app db scripts call the pinned Supabase CLI
why: pnpx resolves the CLI outside the lockfile pin, so db:* could run another version than the catalog
date: 2026-12-31
---

- db:init, db:start, db:gen-types, db:reset, db:stop, db:migration:new, db:migration:up use `pnpm exec supabase`
- `supabase` is already a devDependency via `catalog:` (3.8.0), so exec runs the pinned binary
- Checked: `pnpm exec supabase --version` = 3.8.0, `db:start` and `db:stop` ran against local stack
