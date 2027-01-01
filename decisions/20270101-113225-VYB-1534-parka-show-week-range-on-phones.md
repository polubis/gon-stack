---
ticket: VYB-1534
scope: parka/period-control
summary: Pan a too long period label on one line instead of cutting it
why: The week range did not fit between the arrows at 320 to 480 px; the owner rejected two lines
---

- Label stays on one line at every width, with the typed period change unchanged
- A label wider than its box pans slowly back and forth, about 12px a second, resting at both ends
- Moves only on overflow, measured with `ResizeObserver` through callback refs
  - The popover anchor remounts the trigger after mount, so object refs kept observing dead nodes
- Pauses on hover, keyboard focus and press
- Reduced motion: no pan, the label scrolls sideways by hand
- No persistent pause control, so WCAG 2.2.2 is only partly met for users without reduced motion
- Shared control, so finance behaves the same
