---
ticket: VYB-1292
scope: repo
summary: Align kdebek tests with conventions and cover missing behaviour
why: Kdebek specs read storage, used raw Playwright and untyped selectors, and several sections had no tests.
date: 2026-12-31
tags: [testing, kdebek]
---

- area treated as a whole: apps/kdebek unit and e2e tests
- consent choice is asserted through the dialog switches after reload, not through localStorage
- typed data-e2e ids replace role selectors for dialog, tabs and switches; only source change is data-e2e
- shared viewports and network stubs live in src/__e2e__
- new specs: faq, closing booking section, discoverability; new unit test: booking widget
- visual baselines left untouched, so images stay enabled in screenshots
- found, not fixed: offer tabs lack arrow keys, Escape does not close the mobile menu
