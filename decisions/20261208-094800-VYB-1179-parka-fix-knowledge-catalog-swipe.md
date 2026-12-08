---
ticket: VYB-1179
scope: parka/knowledge
summary: Fix knowledge catalog swipe showing duplicate then swapped data
why: Swipe neighbour showed current catalog summary and unfiltered topics, then swapped on settle; must match finance and time.
date: 2026-12-08
---

- Summary takes summary prop; context adds summaryFor and topicsFor per catalog
- One CatalogView renders picked catalog and both swipe neighbours: same layout, filters, scope
- Removes layout jump and data swap after drag settles
- Test: neighbour shows own counts while dragging
