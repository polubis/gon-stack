---
ticket: VYB-1512
scope: repo
summary: Lock batch workers per worktree, share a lock only for the database
why: One machine lock made workers wait for each other even when they shared nothing
---

- Builds, servers and Playwright without a database take a lock under the worktree git dir
- The shared lock stays for database work and, for now, `git commit`
- Batch Playwright runs use `--workers=2`: at default workers, 3 suites on 4 cores gave a `clock.pauseAt` flake
  - 2 workers: 2 runs all passed (211 tests), 88 s against 145-158 s
