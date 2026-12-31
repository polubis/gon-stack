---
ticket: VYB-1495
scope: parka
summary: Update banner rises above the dictation and calculator popup
why: The popup backdrop shares the popover layer and covered the banner, so it could not be clicked
date: 2026-12-31
tags: [z-index, app-update]
---

- Popup marks itself with `data-popup`; while one is open the banner moves to the toast layer
  - always on the toast layer it would cover the icon search popover and its mic button
- Banner host is first in body, so popovers and toasts paint over it on a shared layer
- New e2e spec covers the calculator and both icon searches
