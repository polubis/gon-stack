---
ticket: VYB-1008
scope: parka/access-tokens
summary: Empty tokens screen shows one generate control, not two
why: UX rule 9 forbids the same control twice on screen; the header button repeated the empty-state action.
date: 2026-12-16
tags: [ux, access-tokens]
---

- Header "Generuj" hidden while the list is empty; the empty-state action keeps `access-tokens:add` and is the only one
  - Header button returns once a token exists or on load error
- Unit tests: one generate control when empty, one in header when a token exists
- Evidence video at all 8 breakpoints (320-1920) shows a single control
- Added `semver` overrides (7.8.6, 6.3.2) to pass `pnpm audit:check`
