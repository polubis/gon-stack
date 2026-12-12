---
ticket: VYB-1253
scope: parka/db
summary: Send a task key placeholder so inserts match generated types
why: Generator marks NOT NULL time_tasks.key required on Insert; the types are the source of truth, so code adapts.
date: 2026-12-12
tags: [db, types]
---

- time_tasks.key is NOT NULL without default, so generated Insert requires it; db-schema.ts now matches plain db:gen-types plus prettier
- insert trigger assign_task_key always overwrites key, update trigger keep_task_key keeps it, so any placeholder is safe
- shared TASK_KEY_PLACEHOLDER in shared/time.ts used by create-time-task, create-time-backlog-task and recurring materialization
- no generator workaround, no schema change
- pgTAP task-keys test covers generated unique keys and upsert keeping the key
- replaces the earlier gen-types script attempt on this branch, which never reached main
