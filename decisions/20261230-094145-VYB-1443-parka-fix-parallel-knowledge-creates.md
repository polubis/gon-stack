---
ticket: VYB-1443
scope: parka/knowledge
summary: Make parallel MCP knowledge creation safe
why: Agents create courses in parallel; topics shared positions and lessons with one new tag failed
date: 2026-12-30
tags: [supabase, mcp, concurrency]
---

- Reproduced with concurrent MCP calls: duplicate topic positions, lesson failures on duplicate tag key and deadlock
- Topic creation takes the same catalog row lock as lesson creation, so both queue together
- Lesson tags: taken in lower-cased name order, `on conflict do nothing` plus re-read
  - Catalog locks cannot cover tags, they are shared by all catalogs of a user
  - Ordering removes the deadlock that `on conflict` alone keeps for tags listed in opposite order
- New migration only, same signatures, deployed worker unchanged
- Race covered by a real-backend e2e spec; pgTAP checks the lock and tag reuse, one transaction cannot race
