---
ticket: VYB-991
scope: parka/notifications
summary: Empty notifications state gets a primary action
why: UX rule 16 requires icon, title, description and primary action; the notifications empty state had no action.
date: 2026-11-30
---

- Empty notifications view shows "Dodaj wydatek" button linking to the new expense form
  - Same `Button` + plus icon pattern as the dashboard expense empty state
- Checked all 8 viewports 320-1920 in one recording: button fits, no horizontal overflow
- Tests: unit (link to new expense), e2e (empty state action)
