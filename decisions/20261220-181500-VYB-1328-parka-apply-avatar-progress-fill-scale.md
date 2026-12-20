---
ticket: VYB-1328
scope: parka/time
summary: Scale avatar progress fill from empty first status to full last status
why: The fill started at one step already (1/4), so a task not started still looked partly done; first status must be empty and last full.
date: 2026-12-20
supersedes: 20261220-171500-VYB-1328-parka-restore-category-group-headings
tags: [time, tasks, ux]
---

- Avatar fill is the step index counted from 0 over steps minus 1: 0, 1/3, 2/3, 1 with four steps, 0, 1/2, 1 with three
- A single step stays empty instead of dividing by zero
- Icon turns white only once the fill reaches half, so it stays readable on the light first-status tint
- Hidden screen reader text still says "Status: n/N name", counted from 1 as before
- Unit test covers the fill scale for three and four steps and the single-step guard
