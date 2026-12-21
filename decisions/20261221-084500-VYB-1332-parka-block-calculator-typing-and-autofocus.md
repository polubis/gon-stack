---
ticket: VYB-1332
scope: parka/finance
summary: Lock calculator expression to keypad input and drop autofocus
why: Opening the calculator focused the top field and allowed free typing; the task wants no autofocus and the keypad as the only way to enter values.
date: 2026-12-21
tags: [calculator, ux, a11y]
---

- Removed the focus and select effect and the refocus after each key press, so opening the dialog leaves focus off the expression field
- Expression input is readOnly with inputMode none, so no soft keyboard and no typing; value comes only from the keypad
- Dropped the Enter handler on the field; Wstaw button inserts the result, Esc still cancels
- Placeholder now points to the keypad
- Unit tests rewritten for the keypad flow plus no-focus and typing-ignored cases; e2e spec covers the same and records the video proof
