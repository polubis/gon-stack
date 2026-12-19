---
ticket: VYB-1214
scope: parka/tests
summary: Align unit tests with testing conventions and cover gaps
why: Unit tests reached into DOM internals with querySelector and class names, leaked stubbed globals and left behaviors untested.
date: 2026-12-19
tags: [testing, conventions]
---

- Replaced querySelector, class and data-e2e lookups with accessible queries in skeleton, markdown, mermaid, share-preview, kdebek privacy and swipe-deck tests
- Dropped class-name assertions of FoldedList; now test overflow toggle, click and keyboard Enter
- Download tests (reports, data-export) stub URL per test with cleanup in afterEach; split into one behavior per test, added type, UTF-8 and repeated-call cases
- Skeleton tests cover all four views, hidden from assistive tech in each, via hidden listitem counts
- Modal shell tests add initial focus and focus containment; add trigger tests add keyboard open and Escape close
- Kdebek privacy test: every external link opens safely, each section heading unique
- Left alone on purpose: inert-neighbour swipe tests and chip style tests, no accessible query exists for them
