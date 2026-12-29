---
ticket: VYB-1418
scope: repo
summary: Add Escape close and focus handling to mobile menu
why: Keyboard users could not dismiss the menu and lost focus on open and close
date: 2026-12-29
---

- focus moves to close button on open, back to menu toggle on close button or Escape
- section links leave focus alone so browser continues from target section
- external link opens new tab, so focus returns to toggle
- Escape ignored when already claimed (`defaultPrevented`), e.g. by cookie dialog
- no focus trap added; Tab past last link still reaches page behind overlay
