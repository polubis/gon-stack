---
ticket: VYB-1412
scope: repo
summary: Name controls from content and upgrade @axe-core/playwright
why: axe 4.14 enforces WCAG 2.5.3 label-in-name and failed on aria-label overrides
date: 2026-12-28
tags: [a11y, e2e, dependencies]
---

- parka account button drops `aria-label`; name built from content, sr-only text adds account, email and unread count
- kdebek offer toggle drops `aria-label`; `aria-expanded` alone conveys expand/collapse
  - unused `ariaExpandPrefix`/`ariaCollapsePrefix` copy removed
- `aria-label` cannot satisfy the rule there: axe joins all on-screen text, `aria-hidden` initial and badge included
- @axe-core/playwright 4.13.0 -> 4.14.1
- not reached by e2e scans, still mismatched: dashboard topic/task links, filter/backlog counters, add-menu shortcuts
