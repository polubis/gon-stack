---
ticket: VYB-1513
scope: repo
summary: Check .claude sync at the start of pre-commit
why: A stale .claude failed only at commit-msg, after every long check, and the run was lost
---

- `nitpick --check --pre-commit` now compares generated docs and stale files too, rules still run their `preCommit` part only
- Message names `pnpm nitpick:sync`
- commit-msg runs the same full check as before
- Stale tree: 26 s (warm cache) down to 4 s
