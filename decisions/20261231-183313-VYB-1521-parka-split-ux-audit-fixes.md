---
ticket: VYB-1521
scope: parka
summary: UX/UI audit findings split into tickets, no code changed
why: Fixes touch different files and some need an owner decision, so one large change was rejected.
date: 2026-12-31
---

- New backlog tickets: VYB-1522 to VYB-1529, grouped to limit file collisions
- Already ticketed: VYB-1146 success toasts, VYB-1148 password link, VYB-1149 cookie banner overlap
- Success toasts stay an owner decision: rules ux 4 and 11 against VYB-192
- Rejected: load error shown as empty state, not reproduced on categories and knowledge
- Rejected: two add buttons in empty categories, the empty-state action is required by ux 16
- Rejected: week day cards without action, the card header already has one
- Rejected: faint input focus, the focused border turns near-black
- Rejected: preferences dialog height and lesson end variants break no rule
