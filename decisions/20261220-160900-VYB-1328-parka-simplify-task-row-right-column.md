---
ticket: VYB-1328
scope: parka/time
summary: Show key and time on the right of task rows, no visible status text
why: Progress already shows in the avatar, so the status text and the time under the title only crowded the row.
date: 2026-12-20
supersedes: 20261220-140800-VYB-1328-parka-restore-task-row-listing-cues
tags: [time, tasks, ux]
---

- Right column shows the task key and, only when set, the time as plain text under it; visible status text is gone
- Title stands alone in its column (two lines clamp); the column keeps a fixed minimum height so rows with and without a time stay equal
- Status stays for screen readers as a hidden "Status: n/N name" text next to the avatar
- Removed the container-width rule that shortened the status name on narrow rows
- Unit tests check the hidden status, key over time, no time when unset and a title-only column
