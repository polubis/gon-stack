---
ticket: VYB-1249
scope: parka/time
summary: Fix rows showing through the sticky modal footer corners
why: In the year view period list on desktop, scrolled rows peeked out at the bottom corners of the sticky footer, against the solid footer rule.
date: 2026-12-11
---

- cause: a scrolling frame (`scroll-in-radius`) starts the footer one scrollbar gutter in from its edge, and the footer's own `rounded-b` cut away corner patches where scrolled rows showed
- `ModalFooter` radius now reads `--footer-radius`, fallback frame padding-box radius for non-scrolling frames
  - `scroll-in-radius` sets it to 0: the frame already clips the footer to its round corners
- solid `bg-card` and top-only gradient stay as before (ux rule 14), one shared component
- test: footer keeps a solid background and the radius hook; real look checked by before and after recordings
