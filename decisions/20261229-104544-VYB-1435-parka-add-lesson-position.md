---
ticket: VYB-1435
scope: parka/knowledge
summary: take a lesson position when creating lessons through MCP
why: lessons created in parallel landed in random order and each needed a follow-up update
date: 2026-12-29
tags: [mcp, knowledge, migration]
---

- `create_knowledge_lesson` takes optional `position` (0-100000); left out = end of catalog
- taken position moves only the unbroken run starting there; free position is stored as asked
  - so parallel calls with distinct positions keep them in any arrival order; clamping or always shifting would not
- catalog row locked `for no key update`: parallel appends used to read the same max
- `p_position` has a default, so the deployed worker keeps working after the migration
- function dropped and recreated (new argument), grants re-applied
