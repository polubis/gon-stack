---
ticket: VYB-1172
scope: parka/dashboard
summary: Add dashboard module summarising other app modules
why: User wants one overview screen with the most important numbers from other modules.
date: 2026-12-08
tags: [dashboard, ui]
models: [opus]
---

- New module `modules/dashboard` (EDA store, per-widget load lane), route `/app/dashboard/`, first nav item "Pulpit"
- Presentation/design delegated to Opus subagent per task request
- Reuse existing read-only endpoints (finance, time, knowledge, notifications), no backend or DB change
- Each widget has own skeleton, error (retry, back) and empty state, fails independently
- Post-login redirect and finance route left unchanged
- Time widget ignores overdue tasks older than 14 days (window of fetch)
