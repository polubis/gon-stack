---
ticket: VYB-1001
scope: parka/data-export
summary: Visible focus on format cards, stable download confirmation slot
why: Keyboard focus on format radios was barely visible and the confirmation line popped in, shifting layout.
date: 2026-12-07
---

- Audit of data-export against ux/ui/accessibility/styling rules; module chosen as untouched by open PRs and other VYB tasks of the day.
- Format cards get a brand ring on keyboard focus (has focus-visible), same pattern as other radio cards in time and shared dialogs.
- Confirmation line is a permanent live region with min height, text filled after download: no jumping UI, screen readers announce reliably.
- Test: empty status slot before download, text after download.
- Proof: Playwright recording before and after across 320..1920 widths, no horizontal scroll at any.
