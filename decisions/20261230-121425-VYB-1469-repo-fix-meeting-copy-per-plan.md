---
ticket: VYB-1469
scope: repo
summary: Make polubinski meeting copy match each plan button target
why: Copy promised Google Calendar for every plan, but default and custom plans open LinkedIn
date: 2026-12-30
tags: [copy, polubinski]
---

- Copy now says only calendar plans open "Umów spotkanie" in Google Calendar
- Other options (default, custom) open LinkedIn, copy says so
- Hrefs and labels unchanged, behavior unchanged
- Unit test pins the LinkedIn sentence in the instruction
- Home visual baselines: 15 pngs changed, only the instruction paragraph reflows (full-page height shifts)
