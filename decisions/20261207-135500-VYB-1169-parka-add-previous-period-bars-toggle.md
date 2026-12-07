---
ticket: VYB-1169
scope: parka/dashboard
summary: Show previous period as ghost bars with emphasis toggle
why: Dashed line hid the previous period values; owner wants both periods readable at once as bars and a way to pick which one is emphasised.
date: 2026-12-07
---

- Spending chart draws previous period as transparent bars behind current ones instead of the dashed polyline; SVG overlay removed.
- Shared `Segmented` control (Aktualny / Poprzedni) picks which period is solid; the other stays transparent and sits behind. Local state, default current.
- Legend swatches follow the choice; tooltip and sr-only table list both periods.
- Tests added in dashboard spending-chart test.
- Recorded in Playwright video across day, week, month, year, custom range with fake backend.
