---
ticket: VYB-1002
scope: parka/data-export
summary: Show retryable error toast when export file creation fails
why: Failed export was silent, breaking the error toast rule of Parka UX.
date: 2026-12-09
---

- Export click now catches file creation errors and shows the shared error toast
  - Pattern title, tech code DATA_EXPORT_DOWNLOAD, description, close, retry
  - Success status line cleared on failure
- Added unit test for failure then retry
- Recorded at all 8 viewports (320 to 1920): toast fits, no horizontal scroll
