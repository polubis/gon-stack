---
ticket: VYB-1530
scope: parka
summary: Widen the period control from md and wrap month buttons in headings
why: The week range was cut at 1280 px and h2 inside a button is invalid markup
---

- period control max width grows from md, so the longest week label fits; finance shares the control
- year view month is h2 around the button with span content; heading navigation and the look stay
- phones keep the shortened label, the full period is still in the accessible name
