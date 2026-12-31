---
ticket: VYB-1518
scope: polubinski-dev
summary: Dragging or tabbing to a slide pauses the carousel
why: The plugin stopped on drag or focus while the button still offered "Zatrzymaj"
date: 2026-12-31
tags: [accessibility, carousel]
---

- The hook listens to Embla `pointerDown` and `slideFocusStart` and sets the visitor's pause
  - Same events stop the auto scroll plugin, so label and movement agree
  - The pause survives scrolling away and back, one press resumes
- A plain click or touch on a slide counts too: the plugin already stops on it
- Plugin's `autoScroll:stop` not used: the off screen observer fires it as well
