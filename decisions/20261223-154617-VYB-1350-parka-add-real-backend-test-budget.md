---
ticket: VYB-1350
scope: parka
summary: Give Parka real-backend e2e tests a 90 s budget
why: On 4 cores the long journeys ran out of the default 30 s under load, with no server stall observed
date: 2026-12-23
tags: [e2e, flaky]
workTimeInMinutes: 40
---

- Real-backend e2e failures depend on CPU load
  - Under 4 busy loops main failed 5 tests, the same load passed with 90 s
  - Server and Supabase probes never exceeded 2 s, unanswered browser calls coincide with page reloads
- Set a 90 s timeout on the `chromium-real-backend` project only, fake-backend specs keep 30 s
- Kept one worker per core
  - Two workers were green when idle but left 1 s of margin and cost about 90 s per run
- Not shown: that the originally observed run had no stall, its traces were gone
