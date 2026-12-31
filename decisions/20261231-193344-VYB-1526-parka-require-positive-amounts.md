---
ticket: VYB-1526
scope: parka
summary: Require amounts above zero and name filters on empty side cards
why: A 0 zł expense is a typo and filtered empty cards claimed nothing was ever added
date: 2026-12-31
---

- expense and recurring forms show a field error below 0,01 zł
- server refuses the same on create and update of expenses and recurring rules
  - a row already stored with 0 may keep it, so old data stays readable and can be moved or renamed
  - no database constraint, so legacy rows stay valid
- receipt reader still accepts a zero total: it is a draft the form then refuses
- MCP only reads expenses, nothing to change there
- categories and chart empty states name the active filters
