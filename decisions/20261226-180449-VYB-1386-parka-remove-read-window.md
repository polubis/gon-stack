---
ticket: VYB-1386
scope: parka
summary: Share settings and avatar reads only while in flight
why: A 5 s window could show data changed elsewhere up to 5 s late, and boot does not need it
date: 2026-12-26
tags: [performance, freshness]
---

- Replaced the timed share with `createSharedRead`, which forgets a read once it settles
- Details and the boot-order finding are in the updated VYB-1386 boot entry
