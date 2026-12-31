---
ticket: VYB-1488
scope: repo
summary: Run PR CI on main to save the Turbo cache
why: A PR restores only its own or main caches and nothing saved on main, so every first PR run was cold
date: 2026-12-31
tags: [ci, speed]
---

- `pr-ci.yml` also runs on pushes to `main`: the same jobs give the cache keys and paths a PR restores.
- Runs on `main` are not cancelled by newer merges, since a cancelled run saves no cache.
- The audit step is skipped on `main`: `audit.yml` covers it, and a red audit would block the cache save.
- `TURBO_CACHE_MAX_AGE=7d` evicts old entries, because each save on `main` builds on the previous one.
- Cost: every merge now runs the whole CI once more.
