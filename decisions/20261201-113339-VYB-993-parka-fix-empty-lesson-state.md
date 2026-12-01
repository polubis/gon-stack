---
ticket: VYB-993
scope: parka/knowledge
summary: Empty lesson shows empty state instead of completed
why: Lesson with zero reels was reported as completed and its empty state branch was unreachable, breaking the empty-state pattern
date: 2026-12-01
---

- Cause: complete was index >= total, true for zero reels, so the "Lekcja ukończona" card hid the no-reels branch
- complete now needs total > 0; zero reels render shared EmptyState (icon, title, description, primary action)
- Primary action "Wróć do tematów" closes the viewer; next-reel button disabled, status reads "Brak rolek"
- Test in reel-viewer.test.tsx; video evidence across 320-1920px viewports
- Pre-commit audit failed on new cross-spawn advisory; added override cross-spawn@<7.1.0 -> 7.1.2
