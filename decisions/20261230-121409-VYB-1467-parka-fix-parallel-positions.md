---
ticket: VYB-1467
scope: parka/knowledge
summary: Give parallel MCP creates distinct positions
why: Agents create reels, categories and catalogs in parallel and max + 1 without a lock repeated positions
date: 2026-12-30
tags: [supabase, mcp, concurrency]
---

- Reproduced with 12 concurrent MCP calls per kind: reels, categories and catalogs shared positions
- Reel creation locks its topic row, like topic creation locks its catalog
- Categories and catalogs have no parent row: per-owner advisory transaction lock, one key per table
  - Not an `auth.users` row lock, app roles must not queue unrelated writes on it
- New migration only, same signatures, deployed worker unchanged
- Existing duplicate positions are left as they are, lists still order by position then creation
- Web REST creates take the position from the client, not changed
