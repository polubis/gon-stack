---
ticket: VYB-1417
scope: repo
summary: name polubinski-dev home links from their content
why: aria-label replaced visible text, so link names broke WCAG 2.5.3
date: 2026-12-29
---

- drop `aria-label` and `title` on five home links, name from content as in VYB-1412
- destination and new-tab context kept as `sr-only` text after the visible label
- hover tooltips gone with `title`; visible layout unchanged
