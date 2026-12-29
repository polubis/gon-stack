---
ticket: VYB-1420
scope: repo
summary: Discard unsaved cookie toggles in polubinski-dev
why: Unsaved toggle survived "Wstecz" and the next save stored it as consent
date: 2026-12-29
---

- Reproduced in Chromium: toggle, "Wstecz", reopen showed the unsaved state, both initial states
- Split dialog state into `saved` (committed choice) and `draft` (toggles)
- Draft resets from `saved` whenever the preferences view opens
  - `saved` lives in memory, so the choice holds when localStorage is blocked
- "Wstecz" is the only no-save exit; Escape stays ignored, no X button exists
- kdebek has the same issue (VYB-1263), left unchanged
