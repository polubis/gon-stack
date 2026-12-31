---
ticket: VYB-1498
scope: repo
summary: polubinski-dev meeting testimonial can be paused
why: A self-changing quote with no way to stop it fails WCAG 2.2.2
date: 2026-12-31
---

- Native toggle button under the quote, label names the next action; shown only when there is more than one quote
- Under reduced motion no timer runs and the button is hidden, every quote stays readable in the opinions section
  - Hidden by CSS so the server rendered page does not flash it before hydration
- The quote block announces changes only while not rotating, so screen readers are not interrupted every 5s
