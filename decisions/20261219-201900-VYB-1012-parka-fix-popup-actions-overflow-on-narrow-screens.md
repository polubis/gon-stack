---
ticket: VYB-1012
scope: parka/finance
summary: Wrap popup footer actions so none clip on narrow screens
why: At 320 px the expense popup footer (delete, cancel, edit) overflowed the dialog and Edit was cut off, breaking the no-overflow and RWD UI rules.
date: 2026-12-19
tags: [ux, responsive]
---

- Found with Playwright at 320 px on the finance expense popup; Edytuj button clipped past the right edge
- DialogActions footer and its action group now use flex-wrap, so actions drop to a second row instead of overflowing; wide screens unchanged
- Added e2e detail-footer-narrow: red before the fix, green after; all actions must sit inside the dialog box
- Evidence videos for 320 to 1920 px kept uncommitted in .evidences/VYB-1012
