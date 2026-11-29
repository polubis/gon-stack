---
ticket: VYB-1075
scope: parka/swipe
summary: Swipe neighbours in finance and time show real data, not skeletons
why: All expenses and tasks are already in the store, so placeholders while dragging hid data that was at hand.
date: 2026-11-29
---

- Finance: neighbour month renders the same cards through `useSummaryOf(period)` over loaded expenses
  - Preview card opens no dialogs
- Time: neighbour period renders the same view under the store context with the neighbour anchor
  - Skeleton only past the read horizon (recurring rules not yet turned into tasks)
- Knowledge already showed real neighbour topics, unchanged
- Tests: previous month, next day, previous week real data, skeleton past horizon
