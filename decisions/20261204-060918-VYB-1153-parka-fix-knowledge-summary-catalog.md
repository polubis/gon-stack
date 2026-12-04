---
ticket: VYB-1153
scope: parka/knowledge
summary: Fix knowledge summary to count the picked catalog only
why: Summary tile summed every loaded topic across catalogs, so it never changed when switching catalog.
date: 2026-12-04
tags: [bugfix, frontend]
---

- Summary now built from topics of the picked catalog, filtered from the unfiltered topic list
- Filters (query, tags) still do not shrink the summary, only the catalog does
- Unit test covers catalog switch, first test updated to per-catalog counts
