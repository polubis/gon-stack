---
ticket: VYB-1425
scope: repo
summary: make a fresh agent worktree ready to work
why: every agent worktree needed env files, base commit, rules and package builds prepared by hand
date: 2026-12-29
tags: [worktree, tooling, agents]
---

- `.worktreeinclude` lists the gitignored app env files, Claude Code copies them into new worktrees
- `worktree.baseRef: "head"` in nitpick settings, so a worktree starts at the current branch commit
- `pnpm worktree:setup` is a single `&&` chain in root `package.json`: install, package build, Astro sync, rules sync
  - replaces the earlier script file and its test from PR 412, the chain already stops at the first failure
- factory agent still forbids worktrees
