---
ticket: VYB-1336
scope: parka/time
summary: Finish a task by holding its category icon in any task listing
why: Owner wants the hold of the status menu item also on each list row, including the backlog listing.
date: 2026-12-22
tags: [time, tasks, gesture, a11y]
---

- Row category icon is a hold button with the same 1.5 s duration and the same tinted fill as "Zmień status", the fill spanning the whole row
- Hold and fill moved to one shared file, the menu item keeps its behaviour
- Backlog tasks have no status, so a hold there puts the task on today as done in one write
- A short press does nothing; a done task keeps the button focusable but without the hold
- A pointer travelling over 10px cancels the hold, so a swipe or scroll starting on the icon does not finish a task
- Tasks without a category have no icon and so no hold on the row, the menu item still works
- New parse5 advisory GHSA-wp8c-jm64-5g84 blocked the commit hook; override pins parse5 8.x below 8.1.1 to 8.1.1 (jsdom, dev only)
