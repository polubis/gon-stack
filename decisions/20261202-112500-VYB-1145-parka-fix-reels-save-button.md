---
ticket: VYB-1145
scope: parka/knowledge
summary: One footer Zapisz with spinner in reels editor
why: Per-reel Save buttons gave no feedback and cluttered the modal, so saving moved to one sticky footer button with a spinner.
date: 2026-12-02
---

- Removed per-reel Zapisz buttons; edits live in the dialog and one sticky footer Zapisz saves all changed reels plus the new-reel draft
- Footer button disabled when nothing changed, shows spinner and aria-busy while any write is pending (new usePending in facade/context)
- New-reel field lost its required asterisk and Dodaj button: it is optional now, saved together with edits
- Success toast stays silent by design in shared Toast (conflicts with ux rules 4 and 11), left alone, logged as VYB-1146
- Updated unit tests, added real-backend e2e step for footer save
