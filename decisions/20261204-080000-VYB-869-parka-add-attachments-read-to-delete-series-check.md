---
ticket: VYB-869
scope: parka/time
summary: Overlap series check and attachments read in delete time task
why: Delete with scope following/all waited for two independent reads one after another; one round trip less, same response.
date: 2026-12-04
tags: [perf, backend]
---

- delete-time-task with scope other than this: series check and attachments read now run in Promise.all
- measured with fake round trip latency 25 ms: before 100 ms (4 trips), after 75 ms (3 trips)
- public contract unchanged; series path still ignores the attachments read, files still leave before rows, 404 and 500 kept
- cost: a task in a series pays one unused read, in parallel, no extra latency
- new test delete-time-task-latency covers trips, file order, read failure, 404
- not done: scope this path stays 3 trips, files must leave before the row
