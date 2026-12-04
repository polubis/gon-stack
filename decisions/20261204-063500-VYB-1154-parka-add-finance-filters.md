---
ticket: VYB-1154
scope: parka/dashboard
summary: Add filters panel to the finance module
why: Finance lacked the top right filters panel that time and knowledge already have; users could not narrow expenses by entity values.
date: 2026-12-04
---

- Filters button in finance header, left of Dodaj; opens drawer in the look of knowledge and time panels (URL modal stack)
- Filters: search (shop, products), category, payment method (taken from loaded expenses), kind (bill, recurring, single), source (receipt, manual)
- Client side only: all expenses are already loaded, so total, categories, chart and expense list recount with no new request
- Limits card and detail popups read unfiltered expenses, so limit progress and deep links stay true
- Filters live in query params (q, cat, pay, kind, source), remembered per device under scope finance, restored on Back
- Empty list with filters names them: Brak wyników dla ... plus Wyczyść filtry
- Drawer helpers (Group, Toggle, Radios) copied from knowledge drawer, third copy; shared extraction left for backlog
- Tests: integration filters-flow (5), e2e filters.spec
