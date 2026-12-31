---
ticket: none
scope: polubinski-dev
summary: Stop carousel errors under reduced motion
why: Embla hands out a switched off plugin it never set up, and calling play on it threw on the home page
---

- Auto scroll `play` runs only between Embla's `init` and `destroy`, so no media query is repeated
- After a carousel `reInit` the visibility is checked again, so an off screen one does not keep scrolling
- Every e2e test fails on an uncaught page error
