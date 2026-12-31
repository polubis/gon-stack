---
ticket: VYB-1475
scope: repo
summary: Staged decision entry is checked at the start of pre-commit
why: A bad file name was rejected by commit-msg only after the long checks
date: 2026-12-31
---

- `nitpick --check --pre-commit` runs first in `.husky/pre-commit`
- Rules opt in with `preCommit`, `decisionLog` validates staged entry name and content there
  - missing entry stays a `commit-msg` report
  - docs sync check skipped there
- `commit-msg` checks unchanged
