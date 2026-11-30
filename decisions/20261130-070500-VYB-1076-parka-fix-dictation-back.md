---
ticket: VYB-1076
scope: parka/dictation
summary: Native Back closes only the dictation popup, not the modal below
why: The dictation popup used local state, so Back skipped it and popped the modal under it. URL modal stack makes Back close only the top one.
date: 2026-11-30
---

- `DictationButton` open state now lives in the modal stack (`dictation:<label>`), opened with `openModal`, closed with `closeModal`
- One component serves every place: all text inputs and textareas with mic, task description, fullscreen editors (time, knowledge)
- Back, Esc, reload or deep link stop listening and return focus to the field; a stale URL id is dropped on mount
- Tests: unit Back with a modal under it; e2e on phone for description field, fullscreen editor, name input
