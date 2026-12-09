---
ticket: VYB-1203
scope: parka/time
summary: Backlog badge counts filtered tasks, dialog shows filters note
why: Time badge ignored filters while knowledge badge followed them; backlog narrowed by filters gave no hint or reset.
date: 2026-12-09
---

- time backlog button counts `visibleBacklog` (applyFilters), same as knowledge whose backlog is server-filtered
- new shared `BacklogFiltersNote` (note + "Resetuj filtry") on top of both backlog dialogs when filters narrow the list
- reset keeps sort (and picked catalog in knowledge); knowledge hides note when list empty, empty state already has own clear button
- tests: time backlog count and reset, knowledge count and reset
- evidence: video of both modules, filter, badge, note, reset
