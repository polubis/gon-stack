---
ticket: VYB-1436
scope: parka
summary: Raise long text limits in parka by half
why: Owner asked for 50% more room in textareas, comments, descriptions and reels
date: 2026-12-29
---

- Task, rule and template descriptions 5000 to 7500; comments 2000 to 3000
- Knowledge catalog and lesson descriptions 500 to 750; reel bodies 8000 to 12000
- New migration swaps the check constraints and replaces the SQL functions that repeat the limits
- History value cut grows 500 to 750; MCP message cap 1 MiB to 1.5 MiB so 30 full reels fit
- Short single-line fields, counts, file sizes and the mermaid renderer cap stay
