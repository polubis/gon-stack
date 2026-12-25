---
ticket: VYB-1370
scope: repo
summary: Scope pre-commit to affected workspaces and move e2e to PR CI
why: The commit hook took 10-15 minutes, mostly full verify and e2e; PR CI verified parka only, with no e2e and only for PRs into main.
date: 2026-12-25
tags: [ci, hooks]
supersedes: 20261108-173527-none-repo-restore-e2e-in-commit-verify
---

- Pre-commit runs `precommit:verify`: full format check, then lint, types, unit tests and build of affected workspaces only; staged format and audit unchanged
  - `ci:verify` stays the full local run, e2e included
- PR CI `verify` covers every workspace (was parka and its deps), `e2e` every e2e suite except parka, `e2e-parka` parka on a local Supabase
- PR CI has no base branch filter, so stacked PRs are checked
- `e2e` runs in a pinned `debian:trixie-slim` container: linux screenshot baselines come from Debian 13 and differ ~1% on the Ubuntu runner (29 tests red on the first run)
- `e2e` uses `--filter=!parka` instead of an app list, so a new workspace cannot be silently left out
- Trade-off: an e2e failure is found on the PR, not at commit time
- The `default` ruleset lists no required status checks, so red jobs do not block a merge by themselves
