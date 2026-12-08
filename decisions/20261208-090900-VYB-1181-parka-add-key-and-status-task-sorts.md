---
ticket: VYB-1181
scope: parka/time
summary: Add key and status sorts to time filters
why: Users could not order tasks by key or group them by workflow status, so done and open tasks stayed mixed.
date: 2026-12-08
---

- `TASK_SORTS` gets `key` and `status`; URL param `sort` and drawer radios "Klucz" and "Status"
- `key`: natural order (`VYB-2` before `VYB-10`), tasks without key last
- `status`: workflow order open, custom steps in user order, done; removed step reads as first started step
- Ties keep time order (stable sort); `tasksOn` takes `statuses` (default built-in), all views pass them
- Tests: domain-level UI tests for both sorts in `task-filters.test.tsx`
