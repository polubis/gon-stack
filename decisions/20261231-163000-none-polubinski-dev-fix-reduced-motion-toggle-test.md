---
ticket: none
scope: polubinski-dev
summary: Stabilise reduced motion toggle test
why: The toggle test read carousel slide positions before the carousels were laid out, so the first read could be off by the initial shift and fail under parallel load
---

- The test now waits for `carousels should be laid out` before the first stand still read, same as the sibling test
- Reproduced 2 of 20 failures with 4 workers before the change, 20 of 20 passes after
- No timeout, retry or loosened assertion added
