---
ticket: VYB-1403
scope: parka
summary: Visitor marks a whole shared lesson as read from the list
why: In a shared link the action existed only inside the reel viewer, unlike the app lesson list
date: 2026-12-27
---

- Row "more" menu shell and mark-read item moved to one lesson menu file used by app and shared list
- Shared menu has one item, so it is rendered only with unread reels and after the marks are read
  - No empty menu, no disabled button; focus moves to the row once the trigger is gone
- List and viewer share one completeLesson trigger; each reel is saved like a single mark, no new API
- Shared rows use the app change flash; another catalog or filter set resets the baseline
