---
ticket: VYB-1515
scope: kdebek
summary: Add arrow-key tabs and Escape close to home menus
why: Offer tabs ignored arrow keys and Escape did not close the mobile menu
date: 2026-12-31
tags: [a11y, keyboard]
---

- Offer tablist uses roving tabindex: only the selected tab is in the tab order
- ArrowLeft and ArrowRight move focus and select the tab, wrapping at the ends
- Home and End move focus and select the first and last tab
- Escape closes the mobile menu and returns focus to its menu button
- No inline script added: existing bundled handlers only, CSP unchanged
- E2E covers tab keys in offer.spec.ts and Escape in navigation.spec.ts
