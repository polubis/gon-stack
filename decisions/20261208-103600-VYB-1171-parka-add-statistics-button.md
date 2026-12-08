---
ticket: VYB-1171
scope: parka/stats
summary: Add header statistics icon button with work in progress modal
why: Finance, time and knowledge need a statistics entry point beside the other top controls; for now it only opens a work in progress modal so layout and flow are settled first.
date: 2026-12-08
---

- One shared StatsButton in shared/ui/stats-button.tsx holds the button and its modal, used by finance, time and knowledge; no per-module copies.
- Button is a 44px circular icon (BarChart3, aria-label Statystyki, visible focus ring), like backlog and filters; first draft was a bottom pill, moved to header in follow-up.
- Placed in the header action row: immediately left of backlog in time and knowledge, immediately left of filters in finance (no backlog there). Renders a fragment so row spacing stays stable, no jumping UI.
- Modal id `stats` lives in the URL modal stack (deep link, Back closes it) and shows icon, title and work in progress text with sticky footer close.
- Button does nothing else yet; no data, endpoint or DB change.
- Tests: shared unit test, time integration test (opens modal, sits right before backlog), finance fake-backend e2e.
