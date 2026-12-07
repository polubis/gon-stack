---
ticket: VYB-1167
scope: parka/finance
summary: Add the main period field to finance and time filters
why: Filter counters counted every loaded period while the lists show one, so "20 results" opened an empty list.
date: 2026-12-07
---

- Filters panels of finance and time get an "Okres" field: the same `PeriodControl` as the main view, bound to the shown period
  - changing it in the panel changes the main view, one source of truth, no copy of the state
- Counter on the apply button counts only items of that period (expenses by date, tasks by day)
- New shared `PeriodFilter` (label + group), `PeriodControl` gets `hostsRange` so only one control mounts the own-range popup
- Time `RangeControl` moved to its own file, used by screen and panel
- Knowledge filters left alone: its main view has no period, counters already match the list
- Tests: msw unit for both panels, finance e2e on fake backend; video on real Supabase backend
- Stacked on VYB-1170 (finance rename), base moves to main after its merge
