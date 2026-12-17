---
ticket: VYB-1212
scope: parka/time-knowledge-shared
summary: Split time and knowledge tests, cover date helpers
why: Five flow test files held 5300 lines mixing many behaviours, and date, period and recurring helpers had exports with no test.
date: 2026-12-17
tags: [testing, parka]
---

- area reviewed as a whole: parka time and knowledge module tests plus shared date, period, recurring helpers
- AREA TAKEN, other runs must pick a different area, not time, knowledge, date, period or recurring
- time-flow split by behaviour into loading, swipe, creation, maintenance, views
- task-attachments split into files, images, video
- backlog split into list, moving, editing, filters, with the menu helpers in backlog-menu
- knowledge-flow split into screen, filters, writes
- shares split into list, create, edit, deep links, with msw state in shares-backend
- test count unchanged by the splits (181 in, 181 out)
- new tests: period days, custom range, containment and chart bucket
- new tests: hour of instant, weekday names, local day and time labels
- new tests: addMonths clamping and recurring scopes
- PR 344 and 345 files untouched, flaky overlay-nav and latency tests untouched
- side find: directed() mutates its input, backlog task VYB-1278
- no product code changed
