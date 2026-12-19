---
ticket: VYB-1324
scope: parka/time
summary: Redesign task list rows with progress fill and priority ring
why: Category text, status text and priority pill crowded each row; the icon can carry progress and priority and free room for the key.
date: 2026-12-19
tags: [time, tasks, ux]
---

- Category icon of every task row is now a pie that fills with the workflow position (stage 1 of 4 fills a quarter); backlog rows have no fill
- Ring of ten segments around the icon shows priority (6 lights 6 of 10); category name, status text and priority pill removed from the row
- Group headings stay as screen-reader headings, visible labels dropped; status and priority stay readable for assistive tech
- Status button left the row: More menu has "Zmień status" opening a popup with every step; holding a step 1.5 s sends the task to the last step
- Task key moved to a bold column at the end of the row, like amounts of recurring expenses in finance
- One TaskRow serves day, week, range, period and backlog listings, so every listing got the change
- Unit and e2e tests moved from the next-step button to the status popup; added hold, keyboard and listing-cue tests
