---
ticket: VYB-1501
scope: repo
summary: Worktree setup is the first step in a new worktree
why: "`.claude/` is gitignored, so workers in a new worktree had no rules or skills"
date: 2026-12-31
---

- The factory batch mode starts with `pnpm worktree:setup` and reads rules and skills from the worktree
  - A failed setup or a missing evidence skill stops the run
- A way-of-work rule asks the same of every agent
- No git hook: `.husky/_` is gitignored, so hooks do not run on `git worktree add`, and the sync needs installed packages
