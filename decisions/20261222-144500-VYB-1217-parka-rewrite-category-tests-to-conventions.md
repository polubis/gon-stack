---
ticket: VYB-1217
scope: parka/categories
summary: Align the category test area with the repo testing conventions
why: Task asks to bring one whole test area in line with the rules and cover untested behaviours, 10+ files.
date: 2026-12-22
tags: [testing, categories, msw]
---

- Area is parka categories, outside the files of open PRs 374, 375 and 377
- One stateful msw backend and one screen harness (real layout route) replace the per-file stubs
- Journeys are asserted through what the user sees, not request bodies or notice tones of the store hook
- Repository and mapper tests stay at their own level, checked by reading back instead of capturing requests
- Stored category data is still asserted where the screen cannot show it (icon id, default name symbol)
- New coverage: rollbacks and retries, keyboard paths, stacked popups, reconnect catch-up, a manage e2e spec
- Production code unchanged
