---
ticket: VYB-1401
scope: parka
summary: Shared link lists knowledge like the app, with lesson numbers
why: The public share page had its own listing, without the filters and statistics of the app
date: 2026-12-27
tags: [knowledge, share, ux]
---

- Share page reuses the app parts: catalog picker, filters panel, progress hero, lesson row, status chart
  - read only: no add menu, row menu, category or tag filters
  - no "newest" sort, activity or tag cards: a link carries no dates or tags, and the API stays as is
- Lesson number counts inside its catalog by position, so filters and sorting never change it
  - a partial share numbers only the shared lessons
- "Nowe" badge lives in localStorage as lesson id to reel count, cleared when the lesson is opened
  - first visit, or a memory with no lesson in common, marks nothing
  - reels written in the app and the demo course are not news to the device that made them
