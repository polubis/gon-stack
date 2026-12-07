---
ticket: VYB-1170
scope: parka/finance
summary: Rename the Dashboard module to Finance in parka code
why: The finance module was called Dashboard in code, which blocks that name for a future real dashboard and confuses module naming.
date: 2026-12-07
---

- `modules/dashboard` -> `modules/finance` via `git mv`, history kept
  - also `shared/dashboard-summary`, `get-dashboard` procedure, `schemas/dashboard`, `pages/api/dashboard`, test files
- Symbols `Dashboard*`/`DASHBOARD_*` -> `Finance*`/`FINANCE_*`, `APP_ROUTER.dashboard` and `API_ROUTER.dashboard` -> `finance`
- Internal API `/api/dashboard/` -> `/api/finance/`, only the app itself calls it
- Public URL `/app/` unchanged, no deep link breaks; no DB keys touched
- e2e selectors, locators and docs paths follow the rename, `.nitpick` reference synced
- Left on purpose: Supabase dashboard in `TODO.md` (external product), generic UI rule "Dashboard UI's", nitpick decision-log examples
- `apps/talent-orbit` has its own dashboard page, other app, untouched
