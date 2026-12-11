---
ticket: VYB-1243
scope: parka/time
summary: Replace plus on the primary add buttons with a compose icon
why: The primary add button opens a chooser of forms and managed lists, so a plain plus misled users about what it does.
date: 2026-12-11
---

- time, finance, knowledge: primary "Dodaj" trigger (header button and mobile FAB) uses lucide `SquarePen` instead of `Plus`
  - the button opens a menu of creatable things and their lists, not a single create action; compose pen reads as "create/manage"
  - `ListPlus` rejected: still a plus, same ambiguity
- Plus kept inside list dialogs and empty states, where it adds exactly one item
- Test: time add triggers render the compose icon and no plus
