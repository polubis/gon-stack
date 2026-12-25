---
ticket: VYB-1363
scope: parka
summary: Fix retry loading state and Polish expense count in export
why: A retry claimed there was no data while still loading, and the export legend read "2 wydatków" instead of "2 wydatki"
date: 2026-12-25
---

- VYB-1363 load handlers of reports and data export set initializing again when the previous load failed
  - Views keep deriving empty and skeleton state from initializing, no new view flag
  - Loading banner follows isLoading alone, so a retry is still announced next to the skeleton
  - First load now shows the banner too
- VYB-1364 expense count label lives in the data export domain and picks the form with Intl.PluralRules for Polish
  - No shared plural helper yet, time and notifications keep their own
- One entry for both tickets: they ship as one commit, which takes exactly one new decision entry
