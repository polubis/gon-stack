---
ticket: VYB-326
scope: parka/server-contracts
summary: Add unit tests for expense, recurring, limit, category contracts
why: Server contracts had no tests for scope defaults, alert bounds, intervals and time zones, so input validation could drift unnoticed.
date: 2026-11-30
---

- Module picked: `server-contracts` schemas, no tests on these before
- Expense: default `this` scope, unknown scope, numeric string amount, unknown source, time zone check
- Recurring: default scopes per action, occurrence day format, no daily interval for expenses
- Limit: alert 1-100 integer only, scope enum
- Category: empty name/icon/color rejected
- Black box through public `in` schemas, no mocks needed
