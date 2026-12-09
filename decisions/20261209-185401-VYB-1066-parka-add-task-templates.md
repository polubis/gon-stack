---
ticket: VYB-1066
scope: parka/time
summary: Task templates managed from Dodaj menu, picked in add forms
why: Users repeat the same task setup; a saved template prefills the add form instead of retyping title, notes, category, priority and hour.
date: 2026-12-09
---

- new table `time_templates` (title, description, category, priority, hour) with owner RLS; category and priority FK `on delete restrict` like tasks
- templates ride on the existing time read (`templates` in list-time), plus create/update/delete endpoints under `/api/time/templates/`
- "Szablony" in the Dodaj menu opens a list modal with add/edit/delete, same pattern as categories and priorities; delete asks for confirmation
- template form is the task form without day, repeat and status
- add-task and add-to-backlog forms get a "Szablon" select with `ManageLink` stacked over the form; picking one prefills the fields (backlog skips the hour)
- optimistic create/update/delete with toasts and rollback in store handlers
- template name is its title: no separate name field, one less thing to keep in sync
- tests: integration (msw) for list, empty state, add, edit, delete, prefill, manage link; contract schema; pgTAP for RLS and FKs; e2e on real backend
