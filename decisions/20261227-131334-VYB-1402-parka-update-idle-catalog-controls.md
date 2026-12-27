---
ticket: VYB-1402
scope: parka/knowledge
summary: Disable catalog controls when there is nothing to switch
why: The owner wants the select kept in place and disabled instead of hidden
supersedes: 20261227-120736-VYB-1402-parka-remove-idle-catalog-controls
---

- CatalogPicker always renders arrows and select, disabled with fewer than 2 catalogs
  - Also disabled while catalogs load, so controls never come and go
- Filters panel keeps the catalog field, same disabled controls, in app and shared link
- Catalog name stays visible and in the accessible name of the select
