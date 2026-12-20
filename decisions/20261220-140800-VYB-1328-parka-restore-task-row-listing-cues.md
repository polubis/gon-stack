---
ticket: VYB-1328
scope: parka/time
summary: Redo task list rows with in-circle progress fill and dashed priority
why: VYB-1324 was reverted; the listing still showed category text and a status button, and the task asked for stacked status and key plus a same-size avatar.
date: 2026-12-20
tags: [time, tasks, ux]
---

- Reapplied the reverted VYB-1324 row work and adjusted it to VYB-1328, since main no longer carried it
- Avatar stays one 40 px box: progress fills the circle from the left in the category color on a lighter tint, a ten-dash priority border sits inside the box so size does not grow
- Category name under the title is gone; group headings stay visible
- Status (n/N and name) and task key are stacked on the right, status bold above a muted key, like amounts in finance; row padding and heights unchanged
- Status change left the row: More menu has "Zmień status"; click opens the step list, holding it 1.5 s sets the last step and closes the menu
- Keyboard equivalent: hold Enter or Space on the item for 1.5 s; the last step is also one arrow away in the list
- Unit tests cover the pointer hold, key hold, early release and the stacked layout; the real-backend e2e for custom statuses passes
