---
ticket: VYB-1011
scope: parka/cookies
summary: Animate cookie banner and saved toast entry like other views
why: UX rule 10 wants each view entry as fade plus slight slide, banner and saved toast just popped in.
date: 2026-12-19
tags: [ux, parka, cookies]
---

- Picked cookie consent (shared, no open PR touches it); found banner and saved toast had no entry animation (ux rule 10)
- Added `animate-view-enter motion-reduce:animate-none` to both
- Banner centering used `left-1/2 -translate-x-1/2`, would clash with keyframe transform; switched to `inset-x-4 mx-auto` (same as toast stack), no shift during animation
- Saved toast `sm:` translate centering dropped for same reason
- Found, not fixed: cookie copy is English in Polish app (copy.ts), left for own task
- New e2e cookie-banner-motion.spec: animation present at 8 viewports and centered, none under reduced motion
- Evidence: one webm, 320 to 1920 viewports; Playwright MCP chrome missing, used repo Playwright script
