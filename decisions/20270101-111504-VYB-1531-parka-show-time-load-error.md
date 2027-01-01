---
ticket: VYB-1531
scope: parka/time
summary: Show the load error card when a failure has no message
why: An empty error text was falsy, so a failed load looked like an empty day
---

- Fall back to a Polish description when a failed time load gives no message
- Fixed where the error is stored, so the screen keeps its single `error` check
- Other modules keep the same pattern, out of scope here
