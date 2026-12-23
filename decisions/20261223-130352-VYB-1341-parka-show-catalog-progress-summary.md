---
ticket: VYB-1341
scope: parka/knowledge
summary: Knowledge summary card shows the reel progress of the picked catalog
why: The card counted only fully finished topics, so a partly read catalog showed 0% while its statistics bar showed real progress.
date: 2026-12-23
tags: [knowledge, frontend]
---

- Card ring, headline and three counters count reels of the picked catalog, same formula as the catalog bar in the statistics
- Card was already scoped to the picked catalog and never filtered by study day (VYB-1153); the metric was the difference
- Filters still do not shrink the card
- Dashboard knowledge tile keeps counting topics, out of scope
