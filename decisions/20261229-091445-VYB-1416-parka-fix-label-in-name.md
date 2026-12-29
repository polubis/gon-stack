---
ticket: VYB-1416
scope: parka
summary: put visible text into Parka control names
why: aria-label dropped visible text, so voice control users could not name controls (WCAG 2.5.3)
date: 2026-12-29
---

- name controls from their content as in VYB-1412; extra context stays as `sr-only` text
- filters and backlog buttons read "Filtry 2 (aktywne)", "Backlog 3 (liczba zadań)"
- add menu items drop `aria-label`, so the shown shortcut is part of the name
- lesson rows named from content, progress bar `aria-hidden` there; dashboard topic links use `aria-labelledby`
- reel player and task row already held their visible text, left as is
- axe `label-content-name-mismatch` runs in the tag scans and counts descendant labels as visible text
