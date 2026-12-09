---
ticket: VYB-1189
scope: parka/time
summary: Add N and C keyboard shortcuts to time and knowledge modules
why: Finance already creates items by N and C keys; other modules should create the same way.
date: 2026-12-09
---

- Time - N opens new task form, C opens new recurring task form via shared useShortcut.
- Knowledge - N opens new topic form; no recurring item there so no C.
- Add menu items show kbd hint and aria-keyshortcuts, aria-label keeps accessible name clean.
- Shortcuts stay silent in fields and when any dialog or menu is open (shared hook).
- Other modules (access-tokens, categories, reports) have no create action, left untouched.
- Tests - unit for time and knowledge, e2e on real backend added to real-backend spec list.
