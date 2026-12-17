---
ticket: VYB-1009
scope: parka/data-export
summary: Mark the picked export format and enlarge its radio
why: UX rules ask for clear selected state and usable controls. The format cards showed only a thin border and a tiny native radio.
date: 2026-12-17
tags: [ux, accessibility]
---

- Area chosen: parka data export format picker (same pattern as notifications select controls, VYB-1007)
- Picked format card gets a brand ring, radio is 24px, card has a min height
- New e2e covers the highlight and control size; no unit test, classes are not public behaviour
- Evidence: Playwright recordings at 320, 480, 640, 768, 1024, 1280, 1440, 1920 px
- Rejected: touching reports and other modules, one small module per task
