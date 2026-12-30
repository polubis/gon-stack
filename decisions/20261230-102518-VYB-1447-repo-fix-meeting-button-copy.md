---
ticket: VYB-1447
scope: repo
summary: Name the real meeting button label in polubinski copy
why: Copy told visitors to click "Zarezerwuj spotkanie", a button that does not exist
date: 2026-12-30
tags: [copy, polubinski]
---

- Button labels per plan: "Umów spotkanie" (calendar), "Dogadajmy się" (custom), "Dowiedz się więcej" (default, LinkedIn)
- Only label swapped: "Zarezerwuj spotkanie" -> "Umów spotkanie", no layout or behavior change
- Left open: copy still says the booking goes to Google Calendar, but custom and default plans open LinkedIn
  - Not changed here, ticket asked for labels only
- Unit test pins the calendar label in the instruction
- Home visual baselines: 13 pngs changed, only the instruction line; footer baselines untouched
