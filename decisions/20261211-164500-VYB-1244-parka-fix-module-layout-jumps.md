---
ticket: VYB-1244
scope: parka/layout
summary: Fix layout jumps with fixed-height folded lists
why: Dashboard, knowledge, finance and time screens jumped when data arrived because lists and skeletons had different heights.
date: 2026-12-11
---

- one shared fold: `shared/ui/show-all-fade.tsx` (moved from finance) holds `ShowAllFade`, `FoldedList` and the `FOLD_BOX`/`LIST_BOX` classes; `shared/ui/folded-box.tsx` adds the popup in the URL modal stack
  - same look as the finance expenses list: fade from the bottom, centered "Pokaż wszystkie", full list in a popup; finance reuses it, no copy
- list heights are tokens `--fold-h` and `--list-h` in `index.css`, stepped in rem at 320, 480, 640, 768, 1024, 1280, 1440, 1920 (no raw px)
  - the box is always fixed, the fade shows when rows overflow (measured with `ResizeObserver`, plus a row-count hint for jsdom)
- knowledge: topic list and stat cards (categories, catalogs, tags) fold; skeletons use the same boxes; old "Pokaż więcej (n)" button is gone
- time: day, week day cards, own range, stat cards (categories, active) fold; the popup reuses the existing period dialog; week got its own skeleton
- dashboard: tile body is one grid cell with the skeleton and the real state stacked, so the tile keeps the skeleton height for data, error and empty; today tasks are no longer cut to 4 in the mapper, the tile folds them
- Trade-off: a short list now sits in a box of fixed height, so a few rows leave blank space; chosen on purpose to remove every jump
- Task asked for three videos but names four modules: recorded one per module (dashboard, knowledge, finance, time)
