---
ticket: VYB-1499
scope: repo
summary: polubinski-dev gauge bar slides inside its shape instead of scaling
why: Scaling the vertical bar squashed its rounded corners during the 2s rise
date: 2026-12-31
---

- The full-height bar translates up inside an SVG clip path shaped like the resting bar, so corner radius never scales
  - Animating rect y and height was rejected, support for them as CSS properties is uneven across browsers
- Reduced motion stays covered by the global rule, no per-component variant
- E2E holds the animation a fifth of the way up and compares the gauge with a snapshot
