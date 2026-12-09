---
ticket: VYB-1198
scope: parka/filters
summary: Add asc/desc sort direction to time, finance, knowledge filters
why: Filters let the user pick a sort field but not its direction; finance had no sort at all.
date: 2026-12-09
tags: [ux, filters, sorting]
---

- Direction is a radiogroup "Kierunek sortowania" (Rosnąco/Malejąco, arrow icons) right under "Sortuj według", same chip look as the other groups
  - One shared `SortDirectionRadios` and `shared/sort/direction.ts` helpers, no per-module copies
- Each sort has a natural direction (priority, newest, amount, date start desc); picking a sort resets direction to it
- URL param `dir` written only when it differs from the sort default, so old links keep working
- Finance gets a sort field (Data, Kwota) too; day headings show only while sorting by date
- Knowledge server contract and `filterTopics` accept optional `direction`
- Time "now" marker only shows for time sort ascending, where hour order holds
- Newest knowledge sort relabelled "Data dodania" since direction now says which end is first
