---
ticket: VYB-1535
scope: parka
summary: Keep 0 amounts out of receipt scans and recurring accrual
why: "A 0 zł expense came from an old 0-cost rule and from a scan reading 0 (VYB-1526 rule: amount above 0)"
---

- accrual guard lives in SQL fn insert_recurring_expenses: occurrences only for rules with cost > 0
- new migration 20270101100000 recreates the fn with the guard, signature unchanged, no type regen
- a rule that is free stays active and its mark still moves forward, so no backfill on a later cost edit
- receipt scan: total 0 becomes null, the form gets 0 and the user types the amount
- contract and draft types accept null amount; new manual form uses 0 as before
- guard in the fn, not a CHECK on recurring_expenses, so existing 0-cost rows stay editable
- pgTAP: free rule accrues nothing; unit: scan zero -> unread, positive kept
