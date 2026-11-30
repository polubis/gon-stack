---
ticket: VYB-864
scope: parka/time
summary: Time series edit and delete run chunks and rule read in parallel
why: Long recurring series did one round trip chain per chunk in turn; finance scope already ran them side by side.
date: 2026-11-30
tags: [performance, backend]
---

- time-scope.ts: editTaskSeries, deleteTimeTasks, deleteTaskSeries
  - chunks of 100 ids run together, per chunk order kept (files before rows)
  - rule read starts with the task reads, not after them
- Public contract unchanged: same endpoints, inputs, outputs, errors
- Measured, 25 ms per trip, 250 occurrences, before to after
  - deleteTimeTasks 200 to 75 ms, deleteTaskSeries 275 to 125 ms, editTaskSeries 125 to 50 ms
- New time-scope-latency.test.ts mirrors recurring-scope-latency.test.ts and fails on old code
- Left out: update-time-task seriesTaskIds still after the write, it needs the written row first
