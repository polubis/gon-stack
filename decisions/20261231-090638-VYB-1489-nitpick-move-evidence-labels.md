---
ticket: VYB-1489
scope: nitpick
summary: Evidence labels placed only on free space
why: Labels hid headings and output of stacked blocks and boxes drifted on scroll, forcing image redos
date: 2026-12-31
---

- Placement and in-page overlay moved to skills/evidence/labels.mjs; CLI and scenario helpers unchanged
  - Free spot: above, below, right, left, inside; text, media, controls and other labels are never covered
- No free spot: image gets gutter numbers and a legend composed outside the screenshot, page layout stays untouched
  - Video cannot grow its frame: nearest free spot, else box only; both logged as no-room-for-label
- Boxes use document coordinates and follow their element every frame; off-screen box makes a full-page shot
- Pure placement tested from packages/nitpick, no browser needed in CI
