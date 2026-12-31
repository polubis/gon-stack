---
ticket: VYB-1506
scope: repo
summary: "`.mjs` files are formatted and format-checked"
why: The format globs skipped .mjs, so scripts were never checked
date: 2026-12-31
---

- `format`, `format:check`, the Turbo `//#format:check` inputs and lint-staged include `mjs`
- Reformatted the evidence, mp4-powerpoint and polaczek skill scripts and the uih CSS copy script, no behaviour change
