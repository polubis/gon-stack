---
ticket: VYB-866
scope: parka/notifications
summary: List notifications runs purge and both reads in one round trip
why: Purge of expired rows ran first, so every list paid two sequential trips; reads can skip expired rows themselves.
date: 2026-12-01
tags: [performance, backend]
---

- list-notifications: purge delete, page read and unread count run together
  - both reads filter created_at >= cutoff, so expired rows never show or count, same as after the old purge
- Public contract unchanged: same endpoint, input, output, errors
- Measured, 25 ms per trip: 2 trips ~55 ms to 1 trip ~28 ms
- New list-notifications-latency.test.ts: expired hidden, unread count fresh only, expired removed, one trip; latency test fails on old code
- Left out: delete-notifications and mark-all-read left as is, single write each
- Pre-commit audit failed on cross-spawn advisory (main had no override; #242/#243 still open): added override cross-spawn@<7.1.0 -> 7.1.2, same as those PRs
