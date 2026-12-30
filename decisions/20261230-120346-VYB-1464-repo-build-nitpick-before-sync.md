---
ticket: VYB-1464
scope: repo
summary: nitpick:sync and nitpick:check build the package first
why: The CLI runs from dist, so sync silently wrote old text after a rule source edit
date: 2026-12-30
tags: [nitpick, scripts]
---

- New root script `nitpick:build` (turbo, cached), chained before `nitpick:sync` and `nitpick:check`
- `commit-msg` hook calls `nitpick:check`, its own build line is gone
- Rejected pnpm `pre` scripts: pnpm does not run them by default
- Bare `pnpm nitpick` stays as is: documented in the package README
