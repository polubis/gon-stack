---
ticket: VYB-1199
scope: parka
summary: Add move-to-today row action and soft today mark in period picker
why: Items on other days needed a one-tap move to today in time, finance and knowledge; the date pickers needed a gentle hint of the current day.
date: 2026-12-09
---

- "Przenieś na dzisiaj" menuitem in time task menu, finance expense menu and knowledge topic menu
- Shown only when the item day differs from today; backlog items (time, knowledge) always get it
- Time: `updateTask` day to today or `moveBacklogTask`; knowledge: `updateTopic` studyDay; finance: `updateExpense` keeps time of day via `dayAtCurrentTime`
- `ExpenseMenu` takes optional `onMoveToday`, so the menu stays context free and testable alone
- Shared `PeriodControl` (main select and filters of time and finance) marks today softly: brand dot on the value, `(dziś)` in its accessible name
- Picker options of week, month, year get the dot and `aria-current="date"`; the day date field gets a brand border on today
- Tests: menu item present or absent per module, expense write on today, today mark in period control
- Evidence: three videos (time, finance, knowledge) on local Supabase, in the task
