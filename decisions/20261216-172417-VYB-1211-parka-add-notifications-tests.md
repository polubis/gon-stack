---
ticket: VYB-1211
scope: parka/notifications
summary: Align notifications tests with conventions and cover gaps
why: The notifications suite had one 790-line flow file and weak assertions. Split by behaviour, jest-dom matchers, more edge cases covered.
date: 2026-12-16
tags: [testing, conventions]
---

- Area chosen: parka notifications module (others already done - kdebek, talent-orbit, knowledge, parka access tokens)
- Split `notifications-flow.test.tsx` into listing, read-state, infinite-scroll, selecting, deleting and mark-selected files
  - Shared msw fixtures and lifecycle live in `notifications-backend.ts`, same pattern as time/finance backends
- Assertions use jest-dom matchers and roles instead of `toBeTruthy`, `.disabled` and `querySelector`
- New coverage
  - category update/delete diffs, empty payment, mixed category, bill flag, recurring cycles
  - `putReadAll` and aborted list in the repository, page mapper, age label edges, money edges
  - delete dialog wording, unread badge on empty and failed refresh, retry after load error
  - new `diff-view.test.tsx`
- Rejected: touching e2e specs, the area is covered by unit/integration pyramid base
