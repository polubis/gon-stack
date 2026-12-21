---
ticket: VYB-1331
scope: parka/knowledge
summary: Replace the knowledge backlog (no study day) with an explicit flag
why: A topic landed in the backlog only because it had no study day; an explicit in_backlog flag makes it a real choice and keeps the day independent.
date: 2026-12-21
tags: [knowledge, backlog, migration, mcp]
---

- New column knowledge_topics.in_backlog boolean not null default false, backfilled in one statement as study_day is null, so existing dated topics stay planned and undated ones land in the backlog
- Local time module has no backlog flag either (its backlog is day is null), so there was nothing to copy; the knowledge flag is new on its own
- Old callers keep working: create and update derive the flag from studyDay (null = backlog) when inBacklog is not sent
- Study day stays optional and independent: a topic can wait in the backlog with a day, or sit outside it with none
- MCP: topic JSON carries inBacklog; create_knowledge_topic, create_knowledge_lesson and update_knowledge_topic accept inBacklog; scope undated lists the flag
- Scope names stay (undated = backlog, scheduled = the rest) to keep the API contract
- RPC create functions got a new p_in_backlog parameter, so the old signatures are dropped and the grants re-applied
- UI: topic form gets a "W backlogu" switch instead of the "Do backlogu" button; move to today also clears the flag; stats, dashboard focus and the backlog list read the flag
- Migration proof: supabase/migration-checks/knowledge-backlog.sh resets to the previous version, inserts legacy rows, runs the migration and asserts the flag; run with pnpm db:test:migration
- Knowledge topics only have a study day (no hour), so only the day is covered
