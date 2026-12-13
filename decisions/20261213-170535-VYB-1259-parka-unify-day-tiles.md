---
ticket: VYB-1259
scope: parka/time
summary: Day view task tiles share one size and list only their own tasks
why: The recurring tile was shorter and popped in after loading, and show all on either tile opened every task of the day.
date: 2026-12-13
tags: [ux, layout, skeleton, modals]
---

- both day tiles use the fixed list box of the regular one, and the skeleton draws two of them
- a day with tasks of one kind keeps the other tile, saying it is empty or emptied by the filters, so nothing shifts
- a day with no tasks at all keeps the single page empty state
- the period modal id takes an optional tile suffix, so reload and deep links keep the narrowed list
- month, year, week and range lists carry no suffix and still show every task
- from the recurring list the add button opens the recurring task form
