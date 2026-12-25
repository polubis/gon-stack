---
ticket: VYB-1365
scope: parka/reports
summary: Reports first load status is covered by a test, no new status added
why: The loading banner already announces the first load, a second status would read it twice
date: 2026-12-25
---

- The accessible loading status of the reports skeleton is the view's loading banner, shared with reloads
  - Skeleton blocks stay hidden from assistive tech
- The test requires exactly one status on first load that empties once the month arrives
- Stacked on the VYB-1363 branch, the test fails on main without it
