---
ticket: VYB-1204
scope: parka/knowledge
summary: Jump to a chosen reel from a picker in the reel viewer
why: Swipe and arrows only step one reel; a lesson with many reels needs direct access to a specific one.
date: 2026-12-09
---

- Center "Rolka N z M" in viewer nav became a button opening a picker listing reel number + title
- Picker is a stacked modal in the URL stack (`knowledge:reel-jump?topic=`), rendered by the viewer so it can set position
- Pick goes to that reel and closes the picker; focus returns to viewer so arrow keys keep working
- Reels have no title field: title = first non-empty body line with markdown marks stripped (`reelTitle`)
- Added unit test and a real-backend e2e step
