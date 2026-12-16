---
ticket: none
scope: repo
summary: Transitive vite moved to 8.3.7+ to clear critical advisory
why: New advisory GHSA-p4f5-76q4-ffq7 (vite < 8.3.7) failed `pnpm audit:check` on main and blocked every pre-commit.
date: 2026-12-16
tags: [security, deps]
---

- `vite` is only transitive (astro, vitest, plugins), so no catalog entry exists to bump
- Lockfile-only `pnpm update vite -r`, no `overrides` added: parents' ranges already allow the fix
- `pnpm audit:check`: 0 vulnerabilities
