---
ticket: VYB-1425
scope: repo
summary: Make a fresh agent worktree ready with one setup command
why: Worktrees started from the default branch, without env files, rules or built packages
date: 2026-12-29
---

- .worktreeinclude copies gitignored apps/*/.env and apps/*/.dev.vars into Claude Code worktrees
- worktree.baseRef head set through .nitpick/config.ts settings, Settings type already passes the key through
- pnpm worktree:setup runs frozen install, package build, Astro sync, nitpick sync and stops on the first failure
  - named worktree:setup because pnpm setup is a built-in pnpm command
- script tests use node:test, run by pnpm test and ci:verify, not by the turbo-filtered PR CI step
- main checkout needs pnpm nitpick:sync after merge before the setting applies
