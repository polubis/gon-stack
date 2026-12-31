---
ticket: VYB-1517
scope: parka/time
summary: Task preview reads like a knowledge reel
why: The same Markdown had two looks, task details showed it smaller than a reel
date: 2026-12-31
tags: [tasks, markdown]
---

- Task "Podgląd" drops its `text-sm` override, so both places use the one style set in `Markdown`
- The `className` override of `Markdown` had no other caller and is removed, reels render the same classes
- Surrounding frames stay their own: the details popup keeps its card colour and narrower width
