---
ticket: VYB-995
scope: parka/time
summary: Add x clear button to task comment editor
why: Task comment textarea was the one raw text field without the x clear button required by UX rule 15.
date: 2026-12-03
---

- Audit of parka text fields vs UX rules found raw textarea in task comment editor, no x clear
- Swapped it for shared ClearableTextarea, so x clears, refocuses, shows only when filled
- Kept autofocus with caret at end on open, Ctrl/Cmd+Enter and Escape unchanged
- Added unit test: x empties the new comment, keeps focus, then hides
- Playwright video on all 8 supported viewports, joined in one file
- Side effect: shared field also brings the mic dictation button into the editor
