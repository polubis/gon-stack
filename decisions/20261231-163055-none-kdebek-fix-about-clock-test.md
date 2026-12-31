---
ticket: none
scope: kdebek
summary: Freeze about carousel test clock before the page loads
why: A slow page load let the running fake clock pass the pause time and fail the test
date: 2026-12-31
tags: [e2e, flaky]
---

- about.spec.ts calls clock.pauseAt before goto instead of install then pauseAt after load
- Autoplay time moves only through runFor, so load duration no longer matters
- Test code only, the about gallery and every assertion are unchanged
