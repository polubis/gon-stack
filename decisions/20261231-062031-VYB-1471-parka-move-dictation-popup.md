---
ticket: VYB-1471
scope: parka
summary: Dictation popup sits above the icon search popover
why: The icon popover covered the popup, so Wstaw and the preview could not be clicked
date: 2026-12-31
tags: [z-index, dictation]
---

- Shared popup backdrop moved from the modal layer to the popover layer token
  - same layer, later portal paints on top, no new token
  - calculator popup shares the component and moves with it
  - app update banner now sits under an open popup
  - toasts stay above, so the cut-text notice stays visible
- New e2e spec covers expense and task icon search on a wide screen
