---
ticket: VYB-1439
scope: parka
summary: Reach the app update banner by keyboard while a modal is open
why: A modal focus trap cycles only its own elements, so Tab never reached the banner buttons
date: 2026-12-29
tags: [accessibility, focus, modals]
---

- reproduced in Chromium with the expenses modal open before changing code
- toast focus handling generalised to floating layers and renamed to floating-focus
  - the toast stack and the update banner host register as layers in the top modal Tab order
- dismissing the banner from the keyboard returns focus to where it came from
