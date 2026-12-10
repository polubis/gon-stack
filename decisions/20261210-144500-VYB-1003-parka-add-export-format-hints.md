---
ticket: VYB-1003
scope: parka/data-export
summary: Add format hints and expense count to data export
why: Export format choice gave no hint what CSV or PDF is for or how much data goes out, so users guessed.
date: 2026-12-10
---

- Area picked: data-export, small isolated, no overlap with knowledge reel, list effects, calendar views or sharing
- Each format card now shows a one-line use hint, legend shows the expense count
- Skeleton mirrors the two-line card so layout does not jump on load
- Success stays inline, toasts are failure only by existing design
- Proof: one recording across 8 viewports 320-1920 plus 3 screenshots, backend mocked
