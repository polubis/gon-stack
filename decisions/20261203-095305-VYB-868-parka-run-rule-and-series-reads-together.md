---
ticket: VYB-868
scope: parka/recurring
summary: Overlap rule check and series ids reads in update recurring
why: Occurrence edit waited for two independent reads one after another; one round trip less, same response.
date: 2026-12-03
tags: [perf, backend]
---

- update-recurring with occurrenceDate: rule existence read and series expense ids read now run in Promise.all
- measured with fake round trip latency 25 ms: before 200 ms (8 trips), after 175 ms (7 trips)
- public contract unchanged; missing rule still 404 before any write, failed read still 500 before any write
- new test update-recurring-latency covers trips, 404 and read failure
- not done: overlap expense edit with rule edit, partial state risk on failure
