---
ticket: VYB-1500
scope: repo
summary: Outside files rerun and select the nitpick tests
why: A cached or unselected test run could hide a break in .nitpick/ or scripts/clean-tmp.mjs
date: 2026-12-31
---

- `@repo/nitpick#test` inputs cover `.nitpick/**`, `apps/*/package.json` and `scripts/clean-tmp.mjs`
- Turbo `affectedUsingTaskInputs` makes `--affected` follow those inputs
  - `--filter` behaves as before
- `ci:affected` ends with the affected nitpick tests, the only tests in the commit hook
- The vitest config drops the `GIT_*` variables of a hook, tests never touch the committing repo
