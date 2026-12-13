---
ticket: VYB-1006
scope: parka/time
summary: Week days emptied by filters say so instead of looking free
why: With filters on, a day whose tasks were all hidden read "Wolny dzień" and was blank in the hour grid, which is false.
date: 2026-12-13
tags: [ux, filters, empty-state]
---

- day card with only hidden tasks names the filters, counts what they hide and offers to clear them
- hour grid (1536px and up) shows the same as a compact note in the day's all-day cell
- a day with no tasks at all stays "Wolny dzień"; partly filtered days are unchanged
- clearing keeps the chosen sort and direction; that reset now lives in one domain helper
