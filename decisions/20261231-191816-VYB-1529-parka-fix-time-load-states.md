---
ticket: VYB-1529
scope: parka
summary: time load error spans the grid, empty period shows placeholder
why: The error card shrank to one xl grid column and an unread far period rendered nothing
date: 2026-12-31
---

- Load error is wrapped to take all 12 columns at xl; the shared error state stays unaware of the grid
- An empty period still being read shows a skeleton of its view instead of nothing
  - Day view keeps its card and fills only the list box with rows, so its height does not change
  - Keeping old data was not an option, the new period has none to keep
