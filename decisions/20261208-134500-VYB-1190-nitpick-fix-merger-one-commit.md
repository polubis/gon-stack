---
ticket: VYB-1190
scope: nitpick
summary: Merger agent bundles picked PRs into one commit
why: One commit per merged PR made the bundle PR noisy, a bundle should be a single transformed commit.
date: 2026-12-08
---

- Picked PR heads are staged with `git apply --3way --index` of merge-base diffs one after another, nothing committed in between.
- Source PR decision logs are unstaged before commit, hooks allow exactly one new decision log per commit.
- Bundle commit is rich: subject lists included PRs, one bullet per PR; one bundle decision entry.
- Dropped the one-PR-per-commit rule, kept never merge, no force-push, skip conflicts, retry one flaky gate.
- Bundle branch must hold exactly one commit over main, checked with rev-list.
