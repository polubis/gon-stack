---
ticket: VYB-1330
scope: repo
summary: Add plain TS compliance package with consent and getAgreement
why: kdebek, polubinski-dev and parka each carried their own cookie modal; one generic package removes the copies and keeps behavior identical.
date: 2026-12-21
tags: [cookies, consent, package, e2e]
---

- New packages/compliance, plain TS, no framework. consent(config) builds banner, preferences, reopen trigger and optional saved toast. Reads via getAgreement(type, storage)
- Four agreement types: necessary, performance, functional, marketing. defineStorage picks the optional subset, so unused types fail at compile time
- Every class is prefixed (config prefix) and themed through CSS variables mapped to app tokens inside one app file
- Behaviors abstracted as options: blocking vs dismissible mode, manual mode, expiry and version, reload on withdraw, onChange hook, URL route adapter, e2e id map
- E2e first: parka had no cookie e2e, added 9 tests. kdebek and polubinski-dev already had full cookie e2e, kept unchanged and green after integration
- Parka stored categories renamed to the four types and storage version bumped to 2, so existing visitors are asked once more
- Look changed slightly (plain CSS instead of Tailwind classes, lucide icons inlined): linux visual baselines regenerated, win32 baselines not regenerable here
- Dropped per-category icons and the mobile-only back button in parka preferences, the close button remains
