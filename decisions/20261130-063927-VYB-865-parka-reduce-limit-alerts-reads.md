---
ticket: VYB-865
scope: parka/server
summary: Limit alerts read limits and month expenses with products in one trip
why: Every expense create/update ran limit alerts as four chained reads, and an id list for products could outgrow the URL.
date: 2026-11-30
tags: [performance]
---

- notifyReachedLimits: limits and month expenses read together, receipt_items embedded like the dashboard does
  - Dropped the extra items read with a long in(ids) filter
- Category names read lazily, once, only when a limit is reached
- Public API, notifications and payloads unchanged
- Measured with fake 25 ms round trip, 600 expenses x 5 items, 3 limits: 108 ms to 82 ms, 7 to 6 trips
- Cost: user with no limits now pays one expenses read it skipped before
- Other area than VYB-864 (time-scope.ts), no shared files
- Tests: split receipt counts toward product category, no limits stays silent, latency bound tightened
