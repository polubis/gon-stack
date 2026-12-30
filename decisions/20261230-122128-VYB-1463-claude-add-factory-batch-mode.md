---
ticket: VYB-1463
scope: claude
summary: Factory agent gets a batch mode next to single-task mode
why: Orchestrated runs overrode one-task, no-worktree, main-only and own-PR rules by hand
date: 2026-12-30
tags: [factory, agents]
---

- Modes picked by input: tag = single-task (default), task ids + worktree = batch
- Batch: one commit per task on the caller's branch, no push or PR; the PR opener sets review
- Shared ports, Supabase and commit hooks serialized by `flock` on a file in the git common dir
- Flaky test: run once more, report, no fix, no new task
- Single-task text unchanged, only its headings are labelled
