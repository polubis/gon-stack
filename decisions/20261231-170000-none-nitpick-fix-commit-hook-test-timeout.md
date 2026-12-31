---
ticket: none
scope: nitpick
summary: Give commit hook tests room under load
why: Full ci:verify runs slowed the amend tests past the 5s default timeout
date: 2026-12-31
---

- `Commit hook` describe in `amend.test.ts` gets a 30s timeout, the only change
- its tests spawn the node CLI and make real git commits, 1-2s alone, over 5s under parallel load
- the default timeout and other tests stay as they are, no retries, no assertion changed
