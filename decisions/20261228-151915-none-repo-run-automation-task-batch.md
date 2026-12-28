---
ticket: none
scope: repo
summary: One batch branch, one commit per unit, serial waves
why: Four of five units touched hot files (hooks, lockfile), so parallel waves were unsafe
date: 2026-12-28
---

- Units: VYB-1414, VYB-1409, VYB-1412, VYB-1223, then VYB-1410 with VYB-1411
  - jsdom and msw merged: shared lockfile and same parka tests
- Hook change went first, so later commits skipped E2E
- E2E ran on each unit after it, before its commit
- Open PR #402 (VYB-1370) edits the same pre-commit and README and moves E2E to CI
  - VYB-1414 followed as written: CI unchanged
