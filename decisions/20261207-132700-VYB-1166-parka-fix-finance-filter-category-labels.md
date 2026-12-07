---
ticket: VYB-1166
scope: parka/dashboard
summary: Fix raw category.* keys in finance filter panel
why: Default categories store a category.<slug> symbol, the filter chips printed it raw instead of resolving the label.
date: 2026-12-07
---

- Cause: dashboard filters-drawer rendered category.name directly, default categories hold symbols like category.other
- Every other finance view already maps through categoryLabel, only this panel missed it
- Fix: render categoryLabel(category.name), user-made names pass through unchanged
- Test: filters-flow covers default category shown as Inne, no raw key
- Time and knowledge filter panels use own user-made categories, not touched
