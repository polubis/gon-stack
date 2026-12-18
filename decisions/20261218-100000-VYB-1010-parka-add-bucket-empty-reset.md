---
ticket: VYB-1010
scope: parka/finance
summary: Chart bucket empty state carries the filter reset action
why: Empty state pattern needs a primary action, and the top note plus empty state repeated the same info.
date: 2026-12-18
tags: [ux, parka]
---

- area taken: parka finance chart bucket dialog, not the tasks listing (VYB-1280)
- filters hide whole bucket: empty state now has "Wyczyść filtry" as primary action
- top filters note shown only when rows are listed, so reset and info appear once
- new test covers empty bucket then reset
- no browser video: needs Supabase and Docker, proof is the unit test
