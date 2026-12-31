---
ticket: VYB-1528
scope: parka
summary: Unify category colour palette and drop off-token styling leftovers
why: Styling rules 2, 3, 7 and ui 4 allow only tokens and listed breakpoints, and the palette was copied three times
date: 2026-12-31
---

- category palette lives once in `shared/category-palette/palette.ts`; categories, time and knowledge constraints import it, values unchanged (19 colours, diffed identical)
- category defaults reference palette entries by index instead of hex copies
- `text-white` on the task avatar fill becomes `text-on-fill`, new token `--on-fill: #ffffff` in both themes
- `z-0` on ghost spending bars dropped; current bar keeps `z-(--z-raised)`
- `-left-[1.7rem]` timeline dot becomes `-left-timeline-dot`, token `--spacing-timeline-dot: 1.7rem`
- home `min-[22.5rem]` (360px, not listed) left as is: moving it to listed `min-[30rem]` changes 360-479px (headline 5xl to 4xl, card w-32 to w-28, time pill hidden), so breakpoint left for owner decision
- `public-nav` still has `min-[22.5rem]`, not in scope
