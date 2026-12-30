---
ticket: VYB-1452
scope: parka/knowledge
summary: Scope share database test counts to the test's own rows
why: Table-wide counts failed on a local database that E2E runs had filled with share links and ratings
date: 2026-12-30
tags: [testing, database]
---

- Three assertions in the share pgTAP tests filter by the test's owner id instead of counting the whole table
  - knowledge-share-rating by reel_owner, knowledge-shares by user_id
- Other counts in both files already run under RLS or filter by own catalog or slug, left as is
- Each changed assertion still fails when its behavior is broken inside the rolled-back test transaction
- Rejected: emptying the tables in the test or relying on db:reset, both only hide leftovers
- Product code and migrations unchanged
