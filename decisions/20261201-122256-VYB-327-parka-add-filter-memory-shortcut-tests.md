---
ticket: VYB-327
scope: parka/shared
summary: Cover filter memory and single-key shortcut
why: Both shared modules had no tests, so storage failure handling and shortcut guards (fields, dialogs, modifiers) were unguarded.
date: 2026-12-01
---

- Module picked: shared filter-memory and keyboard (zero tests, outside modules of open PRs 242-244)
- Added storage test: recall, empty drop, replace, module isolation, clear all, broken storage never throws
- Added shortcut test: key case, ignored in fields and dialogs, modifiers, held key, unmount, latest callback
- Pre-commit audit failed on cross-spawn 7.0.6 (critical), so added override `cross-spawn@<7.1.0: 7.1.2` + lockfile, same line as open PRs 242-244 (security rule), identical hunk should merge clean
- No production code changed
