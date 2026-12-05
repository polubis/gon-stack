---
ticket: VYB-1157
scope: parka/knowledge
summary: Fix reel viewer vertical scroll and snippet scroll leak
why: Vertical scroll in a reel was captured as a swipe and moved the reel, and code snippet x-scroll could drag the whole reel.
date: 2026-12-05
---

- vertical drag no longer captures the pointer; only a pull past reel edge toward next or previous lesson is handled, else native scroll runs
- reel scroller gets overflow-x-hidden so it never scrolls sideways itself
- code blocks and tables get overscroll-x-contain so edge scroll does not chain to the reel
- tests: slanted vertical touch leaves reel in place, snippet drag does not swipe
- limit: synthetic touch in headless Chromium did not reproduce the slow-scroll case exactly; one before-run lost the next sideways swipe
