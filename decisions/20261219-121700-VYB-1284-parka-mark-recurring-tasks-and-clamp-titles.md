---
ticket: VYB-1284
scope: parka/time
summary: Mark recurring tasks like expenses, clamp titles to 2 lines
why: Task rows labelled both kinds with pills; finance marks only recurring, with a small avatar-corner icon.
date: 2026-12-19
tags: [ui, parka, time]
---

- Recurring task row: Repeat icon on the avatar corner (5x5 round, border-line-strong, bg-card, text-brand-dark), sr-only "Cykliczne"; same look as finance RecurringMark
- Regular tasks no marker: RegularMark, `kindLabel`, `kindLabels` props and `time:regular-mark` e2e id removed
- Title `line-clamp-2` in TaskRow; one row component, so day, week, range, backlog and "show all" listings all follow
- Task without category has no avatar: falls back to the labelled pill inline
- Popup keeps labelled pill (not a listing)
- Finance files untouched, no conflict with VYB-1286
- Tests: unit day-tiles updated, e2e clamp check (computed line-clamp 2, height <= 2 lines); vitest time files passed, e2e day-tiles passed
