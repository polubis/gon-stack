---
ticket: VYB-1143
scope: parka/swipe
summary: Cut swipe cost with first-reveal entrances and one summary per period
why: Swipes replayed entrance animations on every view, and dashboard spent most script time on per-expense time zone maths in the summary, not on charts.
date: 2026-12-01
---

- Added `useStaticAfterReveal(ready)`: marks screen root `data-static` 1.5s after first data, one way, never reset
- `index.css` kills `animate-item-in`, `animate-ring-in`, `animate-rise` under `[data-static]`; row in/flash/out transitions untouched
- Swipe neighbours always `data-static`, so dragging never draws entrances
- Wired into dashboard, time and knowledge screens (all swipe users); remount of screen replays entrance as before
- Neighbour interactions kept: previews stay inert as before
- Chose timer over animationend: the set of entrance animations differs per screen
- Profiled dashboard swipe with CDP CPU profile and trace: one summary function plus `Intl` day conversion held about 85% of script time
- `localDay` remembers the day of an instant per zone (bounded 20k per zone); results identical
- `summarizeDashboard` fills a series in one pass over already scoped expenses, was a full pass per bucket
- Dashboard facade keeps a summary per loaded data and period (WeakMap by expenses array): neighbour seen in a drag is reused after the move
- Neighbour periods are memoized objects and `Neighbour` is memo, so the lean render does not recount; `PeriodCards` memoized too
- `SwipeDeck` track gets `will-change: transform` only while dragging; small paint gain, near noise on time and knowledge
- Dropped: `startTransition` for the neighbour mount, no measurable gain
- Chart memo was never the lever: SVG mutations equal before and after (172 / 32 / 0)
- Measured 6 touch swipes, 900 expenses, CPU 4x median, against `main`: round 1 time main thread 6370 to 3112 ms (-51%), knowledge 2466 to 2048 ms (-17%), dashboard 11665 to 10113 ms (-13%)
- Measured round 2 on top, same setup: dashboard main thread 9859 to 2688 ms, script 7682 to 944 ms; at 1x long tasks 12 to 0; time -7% and knowledge -12% at 4x
- Time long-task count not better (5 to 10, around the 50 ms line), time and knowledge cost is native paint and style
- Round 1 and round 2 timing passes differ (second no longer polls `getAnimations` per frame), numbers not comparable across rounds
