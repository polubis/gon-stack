---
ticket: VYB-1255
scope: parka/time
summary: Task status filter lists every workflow step
why: The filter offered only the built-in statuses, so tasks could not be narrowed to a user-configured step.
date: 2026-12-13
tags: [ux, filters]
---

- status chips come from the workflow (open, user steps in order, done), named like everywhere else
  - "Niezrobione" chip is now "Do zrobienia"
- filter values are step ids in the same status query param
- legacy "started" value from saved links or devices means every step between open and done
- picked statuses that no longer exist are ignored once data is loaded
- CI fix: share rollback test holds the failed response until the optimistic row is asserted; the 50 ms delay raced on slow runners
