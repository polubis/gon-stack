---
ticket: VYB-1342
scope: parka/dashboard
summary: Week bars use two finance chart colors and mark finished days
why: Three colors and heights scaled by task count made daily task completion hard to read.
date: 2026-12-23
tags: [parka, dashboard, charts]
---

- Each day has a full height bg-brand/25 bar, filled with bg-brand by done share, same pair as the finance chart
  - Bar height no longer shows how many tasks a day holds; the count stays in the screen reader text
- Day with every task done gets a check badge on top, a shape cue rather than a third color
- Day without tasks shows the plain background, same as nothing done, to keep two colors
