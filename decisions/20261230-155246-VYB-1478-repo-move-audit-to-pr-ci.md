---
ticket: VYB-1478
scope: repo
summary: Dependency audit runs in PR CI only, not on commit
why: The commit audit repeated the PR CI one and needed network
date: 2026-12-30
tags: [ci, hooks, security]
---

- `pnpm audit:check` removed from `.husky/pre-commit`, PR CI `verify` keeps it as the gate
- Security rule in `.nitpick/config.ts` says enforced in PR CI only
- README full local CI row adds `pnpm audit:check`, since no hook runs it anymore
- Accepted: a new advisory now shows on the PR, not at commit time
