---
ticket: VYB-1482
scope: repo
summary: Run a pinned actionlint in the PR CI verify job
why: Workflow syntax and expression mistakes were found only after merge
date: 2026-12-31
tags: [ci]
---

- Step in `verify`, so no new required check and no ruleset change.
- Release binary pinned by version and sha256, checked before unpacking.
- `shellcheck` and `pyflakes` integrations off: they would come unpinned from the runner image.
- A `pr-ci.yml` too broken to start is not linted; required `verify` then never reports and merge stays blocked.
