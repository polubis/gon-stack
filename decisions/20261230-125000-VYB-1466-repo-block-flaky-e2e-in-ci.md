---
ticket: VYB-1466
scope: repo
summary: CI e2e run fails when a test passes only on retry
why: Two CI retries turned a fail-then-pass test into a green PR, so flaky tests stayed hidden
date: 2026-12-30
tags: [ci, e2e]
---

- `failOnFlakyTests` in CI, set once in `createPlaywrightConfig`, so every suite gets it
- Kept 2 retries: they give the trace of the retry and tell flaky apart from broken in the report
- Rejected `retries: 0`: a flaky test would look like a broken one, with no trace to compare
- Local runs unchanged, `parka` keeps its own 2 retries everywhere
- Consequence: a known flaky test now blocks a PR until fixed
