---
ticket: VYB-1245
scope: parka/knowledge
summary: Show a loader in the catalog picker while opening knowledge
why: Opening the knowledge module flashed "Brak katalogów" before catalogs loaded; a placeholder matching the UI is shown instead.
date: 2026-12-11
---

- catalog picker takes `loading` (screen `initializing`): a skeleton pill replaces the name, `aria-busy` is set, "Brak katalogów" shows only once catalogs are really empty
- swipe neighbours (previous/next catalog) are not rendered while initializing, so no hidden "Brak tematów w tym katalogu" either
- test: screen opens with busy picker and no "no catalogs" text, then shows the first catalog name
- evidence: video of the opening with the slowed knowledge API
