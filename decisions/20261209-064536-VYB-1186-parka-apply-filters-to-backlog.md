---
ticket: VYB-1186
scope: parka/time
summary: Apply time filters to backlog, show moved task on its day
why: Backlog ignored the filters set in the time module, and a task moved outside the viewed range stayed invisible on its day until reload.
date: 2026-12-09
---

- `applyFilters` now generic over filterable items; backlog tasks count as open, untimed, one-off
- Backlog dialog lists only tasks matching active filters, with "Brak wyników" state naming them
- Moving a backlog task puts it in the store for any day up to the loaded horizon, not only the viewed range
- Day beyond horizon still arrives via the range load
- Knowledge module has no backlog, left untouched
- Tests: backlog filtered by query, no-results state, moved task visible on next day
