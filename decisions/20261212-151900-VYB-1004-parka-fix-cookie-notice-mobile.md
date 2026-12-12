---
ticket: VYB-1004
scope: parka/cookies
summary: Compact the cookie notice on small screens so forms stay visible
why: On 320 px the stacked three buttons made the notice cover most of the sign-in form; UX rules ask for a usable, non-hiding layout.
date: 2026-12-12
tags: [ux, ui, mobile]
---

- picked cookie notice (shared/cookies) because no other PR touched it today; seen on sign-in at 320 px covering the password field and submit button
- below the sm breakpoint buttons now sit in a grid: "Manage preferences" full width, "Reject optional" and "Accept all" share one row; text-xs there, text-sm from sm up
- notice gap tightened on mobile; desktop row layout unchanged
- e2e cookie-banner-compact.spec.ts: notice at most half of an 800 px screen at 320 and 480 px, reject and accept on one row
- left as is: notice copy is English in a Polish app, filed as separate finding
