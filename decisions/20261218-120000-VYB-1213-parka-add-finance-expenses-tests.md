---
ticket: VYB-1213
scope: parka/finance-expenses-reports-categories-dashboard
summary: Split finance and expense tests, cover repositories, mappers
why: Two flow files held 2100 lines mixing many behaviours, and several repositories and the dashboard mappers had no test.
date: 2026-12-18
tags: [testing, parka]
---

- area reviewed as a whole: parka finance, expenses-management, reports, categories, dashboard module tests
- AREA TAKEN, other runs must pick a different area, not finance, expenses-management, reports, categories or dashboard
- expenses-management flow split by behaviour into page, manual expense, manual products, recurring, recurring receipt, receipt photo; shared msw state in new-expense-backend
- period-control split into swipe, navigation, quick jump, own range, limit; shared page helpers in period-control-page
- test count unchanged by the splits (50 in, 50 out; 68 in, 68 out)
- new tests: categories, reports, finance and dashboard repositories (errors, cache reuse and reset after writes, recurring scope on delete)
- new tests: dashboard mappers (top categories, task order, overdue, week load, study focus, recent notifications)
- no product code changed
