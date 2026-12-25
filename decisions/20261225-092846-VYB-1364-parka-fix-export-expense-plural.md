---
ticket: VYB-1364
scope: parka/data-export
summary: Export format legend uses Polish plural forms for expense counts
why: The legend knew only one and many, so it read "2 wydatków" instead of "2 wydatki"
date: 2026-12-25
---

- Expense count label lives in the data export domain and picks the form with Intl.PluralRules for Polish
  - No shared plural helper yet, time and notifications keep their own
- Stacked on the VYB-1363 branch
