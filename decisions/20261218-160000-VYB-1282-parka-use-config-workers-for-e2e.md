---
ticket: VYB-1282
scope: parka/e2e
summary: Inherit e2e workers from config and retry twice
why: A full e2e run flaked a random spec under load, and parka hard-coded worker counts that differed from every other app.
date: 2026-12-18
tags: [testing, parka, e2e]
---

- week-cards spec failed at random widths only in the full run (task-info cards not found in 5s), it passed alone and on clean main
- worker count now comes from `@repo/vibe-test` for both projects, no `--workers` in the `test:e2e` script and no `workers` in the parka config
- real-backend project five runs on every core stayed green (34 passed, none flaky), so the old "starves wrangler" note was dropped
- `retries: 2` set in parka config only, `@repo/vibe-test` default untouched so other apps keep theirs
- week-cards spec now waits for the week view before counting cards, so a slow load gives a clearer failure
