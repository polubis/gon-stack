---
ticket: VYB-1514
scope: polubinski-dev
summary: Opinions and articles carousels can be paused
why: Content that moves by itself with no way to stop it fails WCAG 2.2.2
date: 2026-12-31
---

- Pause button from the meeting quote became a shared RotationButton, used under both carousels
- Auto scroll no longer starts on init: only the visibility observer starts it, and it is off while paused
  - A carousel set up anew after a resize or motion change stays paused
- Under reduced motion the button is hidden by CSS, as nothing moves
- Gauge snapshot updated: the new buttons move it by a fraction of a pixel, which changes edge anti-aliasing
