---
ticket: VYB-1226
scope: parka
summary: Align server procedure tests with conventions and close gaps
why: Most server procedures had no test and the existing ones asserted query calls instead of results
date: 2026-12-30
tags: [testing, conventions]
---

- area is parka server procedures, earlier runs covered only tokens, latency and a few reads there
- one stateful in-memory db replaces per-file mocks, tests read answers and stored rows
  - it has no row level security, so ownership is asserted only where the code filters by user
- msw over the PostgREST wire was not used, it would tie tests to query strings
- one real-database spec backs what the fake only assumes: upsert, foreign key conflict, step replace
- product code unchanged
