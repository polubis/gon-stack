---
ticket: VYB-1376
scope: parka
summary: Show loading, not the empty state, when a failed load is retried
why: Retry after a failed load claimed there was no data while the request was still running
date: 2026-12-26
tags: [parka, loading, errors]
---

- Same fix as VYB-1363 in access tokens, categories, notifications and time
  - Load handlers go back to the skeleton when retrying after an error
  - Loading banner stays on during the retry so it is announced
- Time only resets when nothing was ever read, so a failed horizon extension never hides loaded tasks
- Backlog dialog also shows its own error state with retry instead of an empty backlog after a failed first load
