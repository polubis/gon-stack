---
ticket: VYB-992
scope: parka/knowledge
summary: Quiz text answer checks on Enter and uses the shared clearable input
why: Typed quiz answer had no keyboard submit and a hand-made clear button, against the keyboard-navigation and text-input rules.
date: 2026-11-30
---

- Quiz question is now a form: Enter checks the text answer, empty answer ignored
- Text answer uses shared ClearableInput (x button, mic) instead of a custom copy
- Clear button label now "Wyczyść: Odpowiedź N" like other fields
- Tests: Enter checks answer, empty Enter does nothing
- Evidence: one recording cycling all 8 viewports 320-1920 on a scratch page, scratch removed
