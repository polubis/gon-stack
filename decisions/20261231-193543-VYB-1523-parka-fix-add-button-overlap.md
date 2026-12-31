---
ticket: VYB-1523
scope: parka
summary: End the page scroll area above the floating add button
why: At 320-375 px the floating button lay on amounts, dates and headings (ui rule 8)
---

- below md, a page with a floating add button ends its scroll area 4.5rem above the bottom nav
- chosen over hide-on-scroll (still covers at rest) and a header button (no room at 320 px)
- cost is less visible content on short screens
- with an overlay open the area still reaches the screen bottom, padded so content does not move
- finance, tasks and knowledge drop the large bottom padding that only served the floating button
