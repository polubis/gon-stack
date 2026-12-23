---
ticket: VYB-1340
scope: parka/finance
summary: Finance header has no account avatar of its own
why: The app navigation shows the account avatar at every width, so the header button was a duplicate
date: 2026-12-23
tags: [finance, navigation, account]
---

- Remove the header account button at every width, not only hide it
  - It was already hidden below md, the bottom nav and the sidebar cover all widths
- Drop the finance avatar read and its store atom, only that button used them
- Unread badge stays on the nav account button, so no information is lost
