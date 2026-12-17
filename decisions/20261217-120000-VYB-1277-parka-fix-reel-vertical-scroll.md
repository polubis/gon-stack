---
ticket: VYB-1277
scope: parka/knowledge
summary: Vertical scroll in reels only scrolls the reel, no lesson jump
why: Scrolling down past the end of the last reel, or ArrowDown/pull gestures, switched to the next lesson. User wanted vertical input to only scroll content, in the app and in shared links.
date: 2026-12-17
tags: [ux, knowledge]
---

- Removed vertical lesson switching from `ReelPlayer` (shared by app viewer and share preview)
  - No ArrowDown/ArrowUp lesson jump, no vertical pull-to-switch gesture, vertical touch drag left to native scroll
  - Left/right swipe and arrow keys between reels unchanged
- Lesson change stays possible via end-screen buttons "Następna lekcja" / "Poprzednia lekcja"
- Tests: replaced ArrowDown/ArrowUp jump test with one asserting keys and vertical pull keep the lesson
- Evidence: video of app viewer and shared link, wheel and keys at bottom/top of reel, lesson stays
- Rejected: keeping jump behind an extra confirm, adds a control nobody asked for
