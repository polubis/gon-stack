---
ticket: VYB-972
scope: repo
summary: Test merge queue bundle of independent open PRs
why: Independent PRs bundled into one PR so one merge makes one deploy instead of one per PR.
date: 2026-12-08
---

- Built by following the merger agent flow on open PRs #276-#283.
- Included: #276, #277, #278, #279, #280, #283, disjoint changed files, no shared manifest or migration, each merged cleanly.
- Skipped #281: shares knowledge-flow.test.tsx with #280 and presentation/main.tsx with #283.
- Skipped #282: shares context.tsx with #281 and failed the pre-commit gate on the flaky expense-write-latency test (158ms vs 150ms limit) while merging.
- Source PRs and branches untouched, nothing merged by the agent.
