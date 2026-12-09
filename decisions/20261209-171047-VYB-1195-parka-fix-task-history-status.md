---
ticket: VYB-1195
scope: parka/time
summary: Task history no longer fails when it holds a status change
why: History API output schema lacked the status field the database allows, so the whole history failed to load for tasks with status changes.
date: 2026-12-09
---

- Added status to TASK_HISTORY_FIELDS so output validation accepts status entries
- Test: history with a custom status change lists instead of failing
