---
ticket: VYB-1448
scope: repo
summary: Make known flaky tests independent of machine load
why: Wall-clock limits and unawaited async work failed under parallel load and blocked commits
date: 2026-12-29
tags: [testing, flaky]
---

- latency tests count sequential round trips on a fake clock (`round-trips.ts`), no wall-clock limits
- expense limits tightened to the real depth, create 4 and update 5 trips
- reel viewer tests wait for the server answer event first, so `findBy*` only covers the render
- overlay nav test waits for the nav, which follows the closed panel through a MutationObserver
- romantic-app keyboard step waits for an enabled, focused button: Enter on a loading button was lost
- no timeouts raised, no retries added
