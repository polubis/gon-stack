---
ticket: VYB-1269
scope: parka/finance
summary: Show upcoming payments as marked rows of the expense list
why: The dashed box for upcoming payments split the card and made its height jump between periods.
date: 2026-12-14
tags: [finance, recurring, ux]
---

- Upcoming payments are rows of the one expense list, under their own day headings, sorted and filtered like expenses
  - Projected into the `Expense` shape for display only, told apart by the `upcoming:` id prefix
  - Marked with a "Nadchodzący" badge, muted amount without minus, no row menu; never in the count, sum or day totals
- Card mixes in only the 2 nearest of the period (was 3 in the own box): the box is fixed, so more would push real expenses out
- "Pokaż wszystkie" lists the period's expenses plus the next payment of every rule, however far
  - Separate upcoming popup and its `upcoming` modal id removed
- Card list uses the shared `FoldedList`, so the button also appears when headings push rows out of the fixed box
- Category chips and counts still come from real expenses only
- Past periods show no upcoming payments, as before
