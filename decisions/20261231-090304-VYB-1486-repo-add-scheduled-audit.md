---
ticket: VYB-1486
scope: repo
summary: Audit dependencies on main daily
why: The audit ran only in PR CI, so a new advisory first surfaced there and blocked unrelated work
date: 2026-12-31
tags: [ci, security]
---

- Added `audit.yml`: `pnpm audit:check` daily at 04:17 UTC and on manual dispatch; any vulnerability turns the run red.
- Separate workflow, not a `pr-ci.yml` trigger, so the schedule runs the audit alone.
- Security rule now says the audit also runs daily on `main`.
