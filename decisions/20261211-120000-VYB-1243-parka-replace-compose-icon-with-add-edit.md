---
ticket: VYB-1243
scope: parka/ui
summary: Replace the compose icon with a custom add-edit icon
why: No lucide icon says "add or edit"; the pen alone did not fit the primary add button that opens forms and managed lists.
date: 2026-12-11
supersedes: 20261211-093000-VYB-1243-parka-replace-add-trigger-plus-icon
---

- time, finance, knowledge: primary "Dodaj" trigger (header button and mobile FAB) uses custom `AddEditIcon` (pencil with a small plus) instead of lucide `SquarePen`
  - one shared svg component `shared/ui/add-edit-icon.tsx`: lucide style, 24 viewBox, `currentColor` stroke, size via `className`, `aria-hidden`
- Plus stays inside list dialogs and empty states, where it adds exactly one item
- Test: time add triggers render the add-edit icon and no plus
