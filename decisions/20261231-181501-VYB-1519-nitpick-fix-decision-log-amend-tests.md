---
ticket: VYB-1519
scope: nitpick
summary: Keep nitpick tests independent of git commit --amend
why: Tests read the outer amend process, so 3 decision-log tests failed inside the hook
date: 2026-12-31
---

- `run` in `src/__tests__/support.ts` passes `amending: () => false`, `run` in `src/run.ts` takes that option and hands it to `createSnapshot`
- decision-log, run, run-edge and prune tests import this `run`, so none reads the outer `git commit --amend`
- before: 3 decision-log tests failed inside an amend hook, after: 449 tests pass inside and outside amend
- `isAmending` and hook behavior unchanged, amend tests keep real `git commit --amend`
