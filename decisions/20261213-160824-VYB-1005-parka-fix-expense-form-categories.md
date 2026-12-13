---
ticket: VYB-1005
scope: parka/expenses-management
summary: Manage categories over the expense form without losing input
why: A user with no category had to follow a page link that dropped everything typed; the recurring form had no way to manage categories at all.
date: 2026-12-13
tags: [ux, ui, forms]
---

- area picked: category handling in the "Nowy wydatek" popup (normal and recurring); no overlap with open work on tiles and card footers
- no-category state is now the shared empty state; its action opens the categories list stacked over the form, like "Zarządzaj" does
- recurring form got the shared "Zarządzaj" link next to the category picker
- products made before the first category existed adopt it, else the save would send an empty category id
- trade-off: one-tap suggested categories live only on the categories page, not in the list popup; filed as a follow-up
- proof: one recording across 8 viewports 320-1920, backend mocked
