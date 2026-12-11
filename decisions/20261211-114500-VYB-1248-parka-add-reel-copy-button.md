---
ticket: VYB-1248
scope: parka/knowledge
summary: Add a copy button to the reel viewer
why: Reels had a progress reset button but no way to take the reel text away, e.g. to paste it into notes.
date: 2026-12-11
---

- knowledge: reel viewer header got a "Kopiuj rolkę" icon button next to the reset one
  - copies the raw markdown body of the reel on screen via `navigator.clipboard`; disabled on the lesson end screen
  - the icon becomes a check mark for 1.5 s, bound to that reel id so swiping away drops it without an effect
  - failure shows the standard error toast with `KNOWLEDGE_REEL_COPY_FAILED` and retry; success a plain toast
- new `animate-copy-pop` token (scale + slight rotate overshoot), off under `motion-reduce`
- tests: copy writes the body and shows then drops the check, copy disabled at the end screen
