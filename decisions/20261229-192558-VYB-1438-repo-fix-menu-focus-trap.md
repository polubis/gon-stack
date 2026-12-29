---
ticket: VYB-1438
scope: repo
summary: Keep focus inside the open polubinski-dev mobile menu
why: Keyboard users could Tab onto page content hidden behind the open menu (WCAG 2.2)
date: 2026-12-29
---

- open menu sets `inert` on its siblings only (banner, header, main)
- cookie layer lives outside those siblings, so it stays reachable
- modal `<dialog>` rejected, it would block the cookie layer too
- close with focus return uses `flushSync`, the toggle must lose `inert` before it takes focus
- widening to desktop closes the hidden menu, otherwise the page would stay inert
