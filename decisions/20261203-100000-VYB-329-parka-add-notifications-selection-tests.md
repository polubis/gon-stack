---
ticket: VYB-329
scope: parka/notifications
summary: Cover notifications selection, keyboard and disabled states
why: Delete and mark-read flows were tested, but selection counter, untick, keyboard, select-all toggle and disabled header buttons were unguarded.
date: 2026-12-03
---

- Module picked: notifications (38 src files, 5 test files, flow test lacked selection behaviors)
- Added tests: counter, untick, Space on checkbox, select all then deselect all, fresh selection after Anuluj
- Added tests: select button disabled on empty account, mark-all disabled when all read
- Left out: push/unread-sync internals, covered by e2e
- No production code changed
