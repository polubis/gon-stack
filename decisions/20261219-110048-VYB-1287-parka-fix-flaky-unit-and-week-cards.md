---
ticket: VYB-1287
scope: parka/e2e
summary: Fix knowledge unit flake, cut week-cards page loads
why: Flaky tests hid real signal; each flake needed its own root cause, and the dev-server one is not a test bug.
date: 2026-12-19
tags: [testing, parka, flaky]
---

- knowledge-writes "shows a created topic": row is re-created when the server id replaces the temp id, so find-then-assert hit a detached node
  - now query and assert in one waitFor
  - under 8 busy loops: failed 1 of 6 runs before, 0 of 12 after
- week-cards: failures were the "Sprawdzanie logowania" screen still up after 5s (hydration plus 1s forced check delay on a starved CPU), not layout. Spec now loads once and resizes through all widths, 11 cold loads become 1
- week-cards per-load failure rate under starvation did not change, only exposure per suite run did; the cause is CPU saturation, no timeout was raised
- task-history: waitForResponse matched any 200 on /api/time/ incl. GET refetches, now only non-GET. Not the cause of the 500s
- task-history residual flake (4 of 40 before and after, extreme load): wrangler ProxyWorker "Network connection lost" on POST/PUT/PATCH/DELETE, GETs auto-recover. Infra, backlog VYB-1289
- accounts.spec networkidle hang seen once, backlog VYB-1290
- full parka e2e retries=0: chromium 194 passed, real-backend 34 passed 1 failed (accounts, VYB-1290)
