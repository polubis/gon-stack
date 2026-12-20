---
ticket: VYB-1329
scope: repo
summary: Add full-page visual baselines to polubinski-dev pages
why: A layout regression like the reverted VYB-1323 passed green e2e because only cookie dialogs had screenshots.
date: 2026-12-20
tags: [e2e, visual-regression]
---

- New specs in home and privacy-policy modules copy the kdebek approach: vibe-test interpreter, 4 viewports, fullPage toHaveScreenshot, Linux baselines committed
- Home states: accepted consent, banner open, preferences view, footer with policy link, expanded FAQ, open plan select, mobile menu (below 1024px)
- Privacy policy states: accepted consent and reopened preferences from the manual trigger
- Shared helpers in src/__e2e__/visual.ts: fixed clock, stopped requestAnimationFrame, seeded Math.random, animations jumped to end state, decoded images
- Hero stars used Math.random and the articles carousel autoscrolled on rAF, so first runs were never pixel stable; both are now deterministic
- Testimonials stay in the visuals, fed by fixtures from the e2e build mode (see the follow-up entry)
- Added home e2e ids (footer, policy link, FAQ trigger, menu, plan select) as HomeE2eId unioned in selectors.d.ts
- Playwright config sets reducedMotion reduce and animations disabled like kdebek; existing cookie baselines stayed valid
