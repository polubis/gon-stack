---
ticket: VYB-1230
scope: parka/finance-tour
summary: App tour covers all modules, can be launched from account menu
why: Tour only described finance; it must present every main module and be re-runnable by hand when the user forgot something.
date: 2026-12-09
---

- tour steps now: dashboard welcome, finance expenses and receipts, finance limits and reports, time tasks, knowledge, notifications and AI assistants; feature-level copy
- new illustrations for dashboard, time, knowledge, alerts; unused finance-only ones dropped
- show/hide untouched: auto-open when never finished or expired, any close persists outcome, server TTL 30 days
- manual launch: account drawer entry "Przewodnik po aplikacji" (GraduationCap) under Ustawienia, dispatches shared `OPEN_TOUR_EVENT`
- tour listens to the event and shows whatever was saved; late server answer cannot override a manual launch
- manual run saves outcome like any run, so it also renews the TTL
- module folder keeps name `finance-tour` (api/db unchanged) to avoid churn
- tests: all steps walked, manual open after completed, drawer entry fires event
