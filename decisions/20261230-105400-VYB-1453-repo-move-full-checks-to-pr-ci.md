---
ticket: VYB-1453
scope: repo
summary: Commit hook checks touched workspaces, PR CI runs everything
why: Commit and push gates repeated the same full checks on every commit and push
date: 2026-12-30
tags: [ci, hooks]
---

- Pre-commit keeps lint-staged and audit, then `ci:affected` (turbo `--filter=...[HEAD]`): lint, types, test, build of touched workspaces and dependents
- Pre-push hook removed, e2e runs in PR CI
- PR CI runs everything: audit, `ci:verify`, e2e of every workspace, parka on a local Supabase
- Replaces PR #402 (VYB-1370), which conflicted with main; kept its e2e jobs, Debian 13 container and local public env values
- Rejected #402 `scripts/affected.mjs`: with full runs in CI nothing needs custom selection, so no new script or script tests
- Accepted gap: hook misses cross-workspace readers and root script or workflow changes, CI catches them
- `e2e` runs in the Debian 13 image pinned by digest (screenshot baselines), upload-artifact pinned by commit
- Not enforced by GitHub: ruleset has an empty required status checks list, owner should add `verify`, `e2e`, `e2e-parka`
