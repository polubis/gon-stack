---
ticket: VYB-1178
scope: parka/knowledge
summary: Add catalog field to knowledge filters
why: Finance and time filters got a main-view field (period); knowledge main view picks a catalog, so its panel needs the same.
date: 2026-12-08
---

- Knowledge filters panel gets "Katalog" field: same `CatalogPicker` as main view (arrows + list), bound to the picked catalog
  - one source of truth (`selectCatalog`), no copy of state
- `CatalogPicker` gets `inFilters` prop: own popover key and e2e id, so both pickers never share open state
- Apply button counter already counts topics of the picked catalog
- Tests: msw unit for switching catalog in panel; video on real Supabase backend
