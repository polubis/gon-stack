---
ticket: VYB-1205
scope: repo
summary: Replace dummy tests with behavior tests in small apps
why: Dummy tests asserted nothing and some tests used test ids; apps lacked coverage of cookie consent, schema data, FAQ, sign-in and errors.
date: 2026-12-10
---

- chose area apps without recent PR overlap: kdebek, polubinski-dev, talent-orbit, one parka ui test
- removed 4 `dummy.test.ts` (expect(true)) in kdebek, polubinski-dev, talent-orbit, parka
- kdebek: new consent, storage (corrupt/blocked/expired/old version) and JSON-LD tests; footer and privacy tests extended with roles, links, anchors
- polubinski-dev: new mappers (testimonial, score) and FAQ accordion tests incl. keyboard
- talent-orbit: new error classes (table driven) and sign-in page tests by labels and roles
- parka modal-footer test uses role and name instead of `data-testid`
- all new tests follow AAA, accessible selectors, user-story names, public behavior only
- content-maker placeholder kept: MDXEditor needs real browser, covered by e2e
- evidence: PR summary of changed files
