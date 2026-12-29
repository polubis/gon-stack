---
ticket: VYB-1432
scope: parka/knowledge
summary: keep underscores inside words as text in reel Markdown
why: names like max_output_tokens written without backticks lost underscores and turned partly italic
date: 2026-12-29
tags: [markdown, reels]
---

- `_` and `__` follow CommonMark word boundaries (Unicode letters, marks, digits); `*` and `**` unchanged
  - standalone `__init__` is bold, as in CommonMark; code span keeps it literal
- inline parser matches the whole string with `matchAll`, so lookbehind sees the preceding character
- emphasis body skips code spans and link addresses, so underscores there never close it
