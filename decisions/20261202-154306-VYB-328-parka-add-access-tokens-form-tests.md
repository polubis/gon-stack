---
ticket: VYB-328
scope: parka/access-tokens
summary: Cover token form keyboard, lifetime and dismiss paths
why: Token list and actions were tested, but form lifetime choice, Enter submit, blank-name and dismiss paths were unguarded.
date: 2026-12-02
---

- Module picked: access-tokens (30 src files, 4 test files, outside modules of open PRs 246-249)
- Added form tests: chosen lifetime sent in days, Enter submits, spaces-only name blocked, Escape creates nothing
- Added secret dialog test: clipboard refusal keeps copy offer, no false "copied" state
- Added confirm test: Escape on pause confirmation keeps token active
- Outside-click on secret dialog left to e2e, jsdom blocks pointer events under Radix modal
- No production code changed
