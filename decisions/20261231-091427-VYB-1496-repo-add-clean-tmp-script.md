---
ticket: VYB-1496
scope: repo
summary: Add pnpm clean:tmp for temporary files and finished worktrees
why: Build caches and old worktrees pile up while agents share the machine
date: 2026-12-31
---

- `scripts/clean-tmp.mjs`: listed cache dirs, `apps/*/dist`, finished worktrees
- Finished = clean, pushed, unlocked, no process, idle 24h, no other ignored files
  - A fresh worktree of a running agent looks finished to git, hence the idle gate
- Other worktrees' caches need the same idle gate and no process
- Own agent processes and idle shells do not block the current worktree
- Root `.turbo` of main stays while another worktree runs
- Without `/proc` (not Linux) only current worktree caches are removed
- `--dry-run` and `--idle-hours=N`; agents run it once, batch workers never
