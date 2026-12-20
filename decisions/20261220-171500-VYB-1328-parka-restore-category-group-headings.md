---
ticket: VYB-1328
scope: parka/time
summary: Restore visible category group headings in task listings
why: The category headings above each group were useful to scan the list, so only the per-row category text stays removed.
date: 2026-12-20
supersedes: 20261220-160900-VYB-1328-parka-simplify-task-row-right-column
tags: [time, tasks, ux]
---

- Group headings with the category dot and name are visible again, as before the redo
- Rows still show no category name; group heading test now asserts the heading is not screen-reader only
