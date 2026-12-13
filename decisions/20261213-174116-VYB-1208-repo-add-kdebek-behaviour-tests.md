---
ticket: VYB-1208
scope: repo
summary: Align kdebek tests with conventions and cover behaviour
why: Navigation, offer, gallery, hero, testimonials and analytics loader had no tests, e2e ids were not owned per module.
date: 2026-12-13
tags: [testing, kdebek]
---

- area reviewed as a whole: apps/kdebek unit and e2e tests
- e2e ids now owned per module (home, cookies) and unioned in selectors.d.ts
- one shared axe helper and one context type replace repeated copies
- new unit tests: hero, testimonials, privacy page, analytics loader
- new e2e specs: navigation, offer, about gallery and stats
- extended theme, cookie dialog, footer, structured data, storage tests
- only source change: data-e2e attributes on offer, gallery, stats
- gallery tests drive time with the playwright clock and pause by keyboard, because a pointer over the gallery pauses it
- found, not fixed: VYB-1263 unsaved cookie toggle, VYB-1264 footer links open Booksy
