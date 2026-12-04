---
ticket: VYB-996
scope: parka/knowledge
summary: Add clear filters action to empty filtered knowledge backlog
why: Empty state pattern needs a primary action; filtered empty backlog was a dead end.
date: 2026-12-04
---

- Knowledge backlog empty state names the filters but had no action (ux rule 16).
- Add ghost "Wyczyść filtry" button, shown only when filters narrow the backlog, same as the catalog empty state.
- Keep top "Dodaj" button: no duplicate add action in the empty state (ux rule 9).
- Fix test backend: undated scope ignored filters, real server applies them.
- Evidence: 8 viewport recordings 320 to 1920 via Playwright, local Supabase.
