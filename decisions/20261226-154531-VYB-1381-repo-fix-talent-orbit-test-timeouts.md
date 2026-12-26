---
ticket: VYB-1381
scope: repo
summary: Give talent-orbit unit tests a load-proof time limit
why: "Pure CPU jsdom tests passed alone but hit the 5 s default when every workspace ran at once"
date: 2026-12-26
tags: [testing, flaky]
---

- Root cause is CPU contention, not a missing wait, so the fix is in the runner config
- talent-orbit vitest gets `testTimeout` 30 s as a hang guard and `maxWorkers` 2, as parka does
- Preferences test drops the user-event delay between actions
- Parka data-export e2e left unchanged
  - the flaky assert waits for app boot, already covered by the 15 s expect timeout and the faster boot
  - no failure in repeated runs under load
