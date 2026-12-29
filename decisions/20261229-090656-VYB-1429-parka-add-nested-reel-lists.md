---
ticket: VYB-1429
scope: parka/knowledge
summary: render nested lists in knowledge reels
why: indented items were flattened, so reel authors could not show hierarchy
date: 2026-12-29
tags: [knowledge, markdown]
---

- child = item indented 2+ columns past the one above; tab jumps to the next multiple of 4
  - more lenient than CommonMark under numbered items, authors often indent 2 spaces
- at most 5 levels, deeper items join the last one, so text stays readable at 320px and recursion is bounded
- slideshow and timeline parts keep the first list item's indentation instead of trimming it
- blank line still ends a list, ordered lists still start at 1, as before
