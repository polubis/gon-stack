---
ticket: VYB-1247
scope: parka/period-control
summary: Period and catalog pickers type their text in, one line
why: Own ranges wrapped on two lines and text swapped abruptly; a short numeric one-line label with eased typing reads cleaner.
date: 2026-12-11
tags: [ux, animation]
---

- Only period control (finance, time, filters) and knowledge catalog picker changed; other selects untouched
- Own range label numeric and short, no repeated month or year (`03–25.10.26`); week, month, year keep names
- Label is one line and truncated; full text stays in aria-label and the sr-only status, visible text aria-hidden
- `useTypedText` swaps characters with cubic ease-in (slow start, very fast end) over 700 ms
- New value mid-swap restarts from the text on screen, so characters are replaced in place and nothing stalls
- Reduced motion, or no matchMedia in tests, swaps text at once
- Alternative rejected: CSS-only animation, cannot retarget characters mid-flight
