---
ticket: VYB-1238
scope: parka/time
summary: Period lists for month and year views, trimmed desktop cells
why: Month and year views showed only counts on mobile; a tap should open a grouped, filtered list of that period.
date: 2026-12-10
tags: [time, finance, modal]
---

- Time month cells show trimmed titles on desktop (3 max, then +N więcej), dots on mobile
- Time: day cell or year month card opens stacked period dialog, grouped per day, URL param `period:<from>_<to>`
- Finance: chart bars became buttons, bar opens bucket dialog with expenses grouped per day, URL param `bucket:<from>_<to>`
- Module filters narrow both lists; top note (shared BacklogFiltersNote with new `lead`) resets them
- Empty result names the filters; sticky modal footer; add form stacks over the list
- Chart tooltip of edge bars stays inside the card
- Decision: one dialog for every span, not per-view modals
