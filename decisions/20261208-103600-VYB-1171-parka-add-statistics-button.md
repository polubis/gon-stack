---
ticket: VYB-1171
scope: parka/stats
summary: Add placeholder statistics button with work in progress modal
why: Finance, time and knowledge need a statistics entry point; for now it only opens a work in progress modal so layout and flow are settled first.
date: 2026-12-08
---

- One shared StatsButton in shared/ui/stats-button.tsx holds the pill and its modal, used by finance, time and knowledge; no per-module copies.
- Placed in page flow at the end of main, not floating: static, secondary, never under the add FAB. Style is the filters/backlog pill (rounded-full, border, card bg).
- Modal id `stats` lives in the URL modal stack (deep link, Back closes it) and shows icon, title and work in progress text with sticky footer close.
- Button does nothing else yet; no data, endpoint or DB change.
- Tests: shared unit test, time integration test (order and modal), finance fake-backend e2e.
