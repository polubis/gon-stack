---
ticket: VYB-1470
scope: parka/knowledge
summary: Store the demo course in one queued database call
why: Two parallel demo starts failed on the duplicate tag index or stored the course twice
date: 2026-12-30
tags: [supabase, concurrency]
---

- Reproduced: one of two parallel starts answered 500 on the tag unique index
  - With category and tags already stored both succeeded and left two courses
- New `knowledge_demo_create` function: one transaction, per-owner advisory lock, category and tags reused
  - A tag-only fix would turn the failure into a duplicate course, catalog names have no unique index
- Security invoker, row level security still applies
- Manual catalog cleanup and its latency test removed, a failure now rolls back everything
- Migrations are pushed before the worker deploy, the old worker keeps working with the new function
