---
ticket: VYB-1007
scope: parka/notifications
summary: Selecting notifications shows a ring and has touch-size controls
why: Select mode only showed a tiny checkbox; ticked rows were hard to spot and controls were under the WCAG 2.2 target size.
date: 2026-12-16
tags: [ux, a11y, notifications]
---

- Area picked for VYB-1007: notifications list in select mode. VYB-1008 should pick a different area
- Ticked row gets a brand ring, so the selection reads at a glance on every viewport
- Row checkbox 18px to 24px, row and selection-bar text buttons get min height, meeting WCAG 2.2 target size
- Seen, not fixed: at 320px the "Powiadomienia" title is clipped by the header buttons
- Proof: one recording across 320-1920px, e2e covers highlight and control size
