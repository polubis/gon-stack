---
ticket: VYB-1451
scope: parka/time
summary: Hold time reads in loading tests instead of a fixed delay
why: The first-load test failed in pre-commit when the 50 ms mock answer arrived before its assertions
date: 2026-12-30
tags: [testing, flaky]
---

- Cause is test timing, not the screen: a 1 ms delay fails it every time, a held answer passes
- Mock backend got `holdReads`, the test releases the answer after asserting
  - The reload past the year test had the same race, so it uses it too
- No longer timeouts, no retries
- The first-load test still fails when the loading bar shows on first load again
