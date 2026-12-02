---
ticket: VYB-867
scope: parka/expenses
summary: Update expense records notification during items rewrite
why: Notification needed only names, yet waited for the items rewrite, so editing an expense with products cost one extra round trip.
date: 2026-12-02
---

- Measured update-expense with products in mocked 25 ms round trips: 156 ms before (6 trips), 130 ms after (5 trips)
- Notification now runs beside the items delete and insert; limit alerts still wait for both
- Response, errors and notification payload unchanged; no schema, endpoint or migration change
- Failed items rewrite can now leave an expense-updated notification, the expense row itself was already updated before it
- Create expense left alone: items insert and names read are already one trip each
- Added update-expense-notify-latency test: result, call order and time bound
