---
ticket: VYB-1402
scope: parka/knowledge
summary: Hide catalog picker controls when there is nothing to switch
why: With one catalog the arrows loop to itself and the list holds a single option
---

- CatalogPicker shows plain name at picker height when fewer than 2 catalogs
  - Same in app and shared link, no disabled controls
- While catalogs load only the placeholder shows, so controls never flash in and out
- Filters panel drops the catalog field below 2 catalogs, both callers decide
- Added a real-backend e2e spec for the 0, 1 and 2 catalog journey of the app
