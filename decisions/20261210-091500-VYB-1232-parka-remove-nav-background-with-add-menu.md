---
ticket: VYB-1232
scope: parka/navigation
summary: Drop nav frost and extend page over empty nav slot with add menu
why: Blur, white fill and a gradient band stayed visible next to the add button after the menu opened; only the button should remain.
date: 2026-12-10
---

- Cause: the hidden bottom nav kept frosted fill, backdrop blur and shadow; below it the shell `bg-aura` gradient showed in the empty nav slot under a hard content edge
- While an overlay is open the nav is transparent, with no backdrop-filter and no shadow; page scroll column grows over the nav space (negative margin, equal padding), content does not move
- All transitions 120ms, off under motion-reduce, and return when the menu closes
- E2E asserts nav fill, blur and shadow at rest, gone while open, back after close; no visible nav gradient and page to screen bottom while open; it failed before the change
- Audit: pre-commit failed on new css-what advisories (not from this change); pinned css-what to 8.1.0 via workspace overrides, `pnpm audit:check` is clean
- Evidence: slow-motion video of the open and close cycle, frames checked
