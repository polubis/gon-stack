---
ticket: VYB-1165
scope: parka/time
summary: Add generic cache decorator for reads, used first by time
why: Frontend repeated identical reads. One decorator with TTL and strategy lets any read be cached and dropped on writes and events.
date: 2026-12-07
---

- New libs/cache createCache().wrap(read, name, ttl, strategy, key) keeps the function signature; adds set, remove, revalidate, invalidate, clear.
- Strategies: cache-first, network-first (falls back to last value on failure), stale-while-revalidate. In-flight reads shared, failures never stored.
- A drop or overwrite beats reads started earlier, so outdated answers are not stored.
- Time wiring: tasks read cache-first 30 s, moves cache-first 60 s, history network-first (5 min offline copy).
- Every write clears the cache before and after; outside change (realtime/MCP) clears and revalidates the tasks read.
- Dictionaries (categories, priorities) arrive in the same response as tasks, so no separate long TTL yet; needs own endpoint reads.
- Existing shared/request-cache stays for dashboard and knowledge, to be moved later.
- Tests: 25 for the lib alone, 12 for time reads (ttl, write drop, refresh overwrite, offline history).
