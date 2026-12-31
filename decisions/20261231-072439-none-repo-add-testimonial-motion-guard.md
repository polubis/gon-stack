---
ticket: none
scope: repo
summary: Keep the meeting testimonial still with reduced motion
why: Its slide-in ran despite reduced motion and made the open plan select visual test flaky by 1px
date: 2026-12-31
tags: [accessibility, flaky-test]
---

- polubinski-dev testimonial-slide-in is off under prefers-reduced-motion
  - visual tests run with reduced motion, so no transform layer is created there
- A composited slide wrapper reproduces the failed CI screenshot: avatar ring 1px lower
- Unfixed test failed 7 of 300 runs on 2 cores with the CI pixel count, fixed passed 300 of 300
- No threshold, retry or baseline change
