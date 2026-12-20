---
ticket: VYB-1329
scope: repo
summary: Freeze testimonials via e2e build mode, fix rotation jump
why: Hiding live testimonials in visuals left the real UI jumping; the build-time data must be frozen for tests and the rotating quote must not move the page.
date: 2026-12-20
tags: [e2e, visual-regression, ux]
---

- Testimonials and their stats are no longer hidden in visual tests; `astro build --mode e2e` swaps the live 4markdown call for frozen fixtures, production builds are untouched
- Playwright webServer now runs `pnpm build:e2e` before `wrangler dev`, so baselines never depend on third-party data
- Meeting section jumped on every 5s rotation (line-clamp-4 quotes of different height in a min-h box); all quotes now share one grid cell, inactive ones invisible and aria-hidden, so height is the tallest quote
- Unit test covers that only one opinion is exposed to the accessibility tree and that it rotates
- visual freeze also stops setInterval, the testimonial rotation timer
- Privacy policy link in footer is a real link: foreground color, underline, primary hover, focus-visible outline; banner link got the same hover and focus states
- Link kept in its footer legal block (no extra nav column) so mobile 320 width layout stays as before, avoiding another VYB-1323 style regression
- Footer element shots hide the sticky header and fixed cookie trigger that floated over them
- footer.tsx was already not prettier-clean on main, now formatted
- All Linux snapshots regenerated (cookie baselines too), suite repeated 10 times with 0 flaky
