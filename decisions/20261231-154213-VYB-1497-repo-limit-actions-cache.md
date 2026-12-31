---
ticket: VYB-1497
scope: repo
summary: Save the pnpm store only on main and prune superseded caches
why: The Actions cache passed 10 GB, so GitHub could evict the Turbo cache of main
date: 2026-12-31
tags: [ci, speed]
---

- `pnpm-store-cache` replaces `cache: pnpm` of `setup-node`: PRs only restore, `main` saves.
- A changed lockfile on a PR starts from the newest store of `main`; `main` starts clean, so the store does not grow.
- `cache-prune.yml` runs on pushes to `main`, daily and by hand (dry run by default).
- It keeps the 2 newest per job on `main` and 1 per open PR, and drops caches of closed PRs and of `setup-node`.
- CodeQL overlay databases come from default setup, so pruning is the only way to bound them from the repo.
- Unknown cache keys are never deleted.
- Its test runs with `node --test` in the `checks` job, because `scripts/` is no workspace.
