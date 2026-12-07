---
ticket: VYB-1168
scope: parka/knowledge
summary: Add statistics cards to the knowledge module like time and finance
why: Knowledge had only a summary hero; the same card-grid statistics as time and finance let the user see progress per status, category, catalog, tag and month.
date: 2026-12-07
---

- Stats computed client-side from loaded topics, like time (taskStats); no new endpoint, no DB change, so RLS and fromSupabaseError untouched.
- Scope is the whole library with active filters, not the picked catalog, so category, catalog and tag breakdowns mean something.
- Cards: Status donut, Kategorie donut, Katalogi progress bars (finished reels), Tagi top 5 with empty state, Tematy w czasie (6 months, added vs finished), Szczegóły rows.
- Quizzes not counted: quiz answers live inside reel bodies and reels load per topic, so a library-wide count would need a new endpoint.
- Shared with time: new shared/ui/stats.tsx (HeroStat, StatRow, CardTitle, BucketChart, BucketLegend) moved out of time/presentation/stats.tsx; Donut, ProgressBar, Ring, Card were already shared.
- Knowledge hero now uses HeroStat; load shows InsightsSkeleton, no topics hides the cards.
- Tests: domain stats unit tests, insights integration tests (msw), real-backend e2e step in knowledge-viewer.
