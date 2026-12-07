---
ticket: VYB-998
scope: parka/settings
summary: Empty devices card gets shared empty state with action
why: UX rule 16 requires icon, title, description and primary action; the devices card showed a bare paragraph.
date: 2026-12-07
---

- Devices card without devices shows `EmptyState` (card variant): phone icon, "Brak urządzeń", description, "Dodaj wydatek" link
  - Same button pattern as the notifications empty state
- Recorded before/after at 320, 480, 640, 768, 1024, 1280, 1440, 1920 px: fits, no horizontal overflow
- Tests: unit (heading and link), e2e at all 8 widths (empty state, no sideways scroll, action opens new expense form)
