---
ticket: VYB-1231
scope: parka/dashboard
summary: Empty dashboard add actions open the module add form
why: New users clicked empty-state buttons and landed on a bare module; the entity form should open straight away.
date: 2026-12-09
---

- Time empty action links to `/app/time/?modal=task-new`, knowledge to `/app/knowledge/?modal=topic-new`
  - Reuses existing modal ids, so deep link, reload and Back keep working per ux rules
- Finance already opened `/app/expenses/new/`, notifications empty action goes to settings, both unchanged
- Added unit test of the hrefs and e2e flow clicking each empty action
