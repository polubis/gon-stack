---
ticket: VYB-1405
scope: parka/knowledge
summary: Show read and current reels as separate states
why: A passed reel looked read and the current colour hid whether the reel was done
date: 2026-12-27
---

- Top bar: colour means read, height means current; the unread current one is grey with a brand outline
- Dropped the "passed counts as read" look; progress saving and counting unchanged
- Unread grey is ink-soft at 70%, as track-strong is below 3:1 on the surface
- Current segment has a minimal width and lists over 20 reels use a smaller gap, so 30+ reels stay legible at 320px
- Read count shows in the counter under the reel (also read out and in its label)
- Header keeps only the position: the longer text would wrap next to the buttons and move the layout
- Jump list marks read reels with a check icon and a screen reader word
