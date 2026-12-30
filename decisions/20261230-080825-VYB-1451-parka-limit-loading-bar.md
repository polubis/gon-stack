---
ticket: VYB-1451
scope: parka/time
summary: Show the time loading bar only on reloads, not on the first load
why: Entering the time module showed the bar on top of the skeleton, two loading signals for one load.
date: 2026-12-30
tags: [parka, time, loading]
---

- `LoadingBanner` in the time screen is active only when data is already on screen (`isLoading && loaded`)
- First load and retry after a failed first load keep the skeleton alone
- Bar kept for real reloads, e.g. reading past the year horizon, so visible data is not hidden without a signal
- Removing the banner from the module entirely was rejected, the UX rules require it on reload
- Creating a recurring task resets the horizon and shows the skeleton, so no bar there either
