---
ticket: VYB-1236
scope: parka/knowledge
summary: Reel swipe only for touch, quiz text wraps inside its border
why: Mouse drag turned pages on desktop and long quiz text overflowed the quiz border in reels.
date: 2026-12-10
---

- Swipe gesture in `reel-viewer.tsx` ignores `pointerType` mouse; touch and pen still swipe, arrow keys and buttons unchanged
- Quiz overflow cause: `fieldset` has `min-width: min-content`; added `min-w-0` on form and fieldset, `break-words` on legend and option text
- Tests: unit for mouse drag ignored, swipe unit uses touch; e2e drag helper dispatches touch-type pointer events (Playwright mouse is now ignored by design)
- Evidence: video of quiz wrapping at 390px and mouse drag leaving the reel unchanged on desktop
