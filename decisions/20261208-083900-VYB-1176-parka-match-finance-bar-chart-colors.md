---
ticket: VYB-1176
scope: parka/finance
summary: Match finance bar chart colors to time chart, drop focus switch
why: Finance spending chart used muted brand tones and an extra period switch; time and knowledge charts use solid brand over brand/25, so finance now matches.
date: 2026-12-08
---

- Current period bars use solid `bg-brand`, previous period `bg-brand/25`, same as `BucketChart` in time
- Removed the "Wyróżniony okres" Segmented switch and focus state; current period is always on top
- Legend dots now round and use the same colors as bars
- Test: switch-emphasis tests replaced with a check that no switch exists
