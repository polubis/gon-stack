---
ticket: VYB-999
scope: parka/home
summary: Landing preview keeps amounts on one line and full task names
why: At 320px preview stats broke "zł" onto own line and truncated task title, which looked broken on first screen.
date: 2026-12-07
tags: [ux, ui, responsive]
---

- Found via playwright pass over public pages at 320-1920px: only 320px broke
- Stat values `whitespace-nowrap shrink-0`, labels may wrap instead
- Task titles wrap instead of `truncate`, no hidden text on small screens
- No unit test: jsdom has no layout, proof is before/after recording on 8 viewports
