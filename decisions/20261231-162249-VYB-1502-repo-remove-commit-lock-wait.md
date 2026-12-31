---
ticket: VYB-1502
scope: repo
summary: Commit in parallel worktrees without the shared lock
why: Parallel workers queued whole commit hooks behind one lock though the hooks share only the git stash
---

- Factory batch `git commit` takes the worktree lock, not the shared one; no check removed
- pre-commit locks only lint-staged across worktrees: its backup sits in the shared stash and is dropped by position
  - without `flock` (not Linux) the step runs unlocked, as before
- Two real commits at once: 158 s with one waiting 82 s, after 99 s with no wait
