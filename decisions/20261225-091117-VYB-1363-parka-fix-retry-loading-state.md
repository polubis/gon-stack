---
ticket: VYB-1363
scope: parka/reports
summary: Retry after a failed load shows loading, not the empty state
why: A retry kept initializing false with no data, so reports and export claimed there was none
date: 2026-12-25
---

- Load handlers of reports and data export set initializing again when the previous load failed
  - Views keep deriving empty and skeleton state from initializing, no new view flag
- Loading banner follows isLoading alone, so a retry is still announced next to the skeleton
  - With initializing reset on retry the old condition could never turn the banner on
  - First load now shows the banner too
- Stacked on the VYB-1362 branch
