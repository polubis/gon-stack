---
ticket: VYB-1200
scope: parka/dashboard
summary: Dashboard titled Podsumowanie, stable skeletons, linked tasks
why: Greeting, date and name differed from other modules; skeletons jumped on load; listed tasks and topics could not be opened directly.
date: 2026-12-09
---

- Header now `Twoje`/`Wasze` eyebrow (owner eyebrow hook) plus title `Podsumowanie`, like finance, time and knowledge
- Dropped greeting, user name and date line with `greetingAt` and `todayLabel`
- Time skeleton: four task rows, week cells of the same height as loaded; knowledge skeleton keeps focus section with divider and three rows
- Today tasks link to `/app/time/?modal=task-view:<id>`, focus topics to `/app/knowledge/?modal=topic-reels:<id>`
- Notifications keep the single `Otwórz` link, no per-item target exists
- Tests: header title, no greeting, task and topic links; e2e heading updated
