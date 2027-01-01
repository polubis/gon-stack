---
ticket: VYB-1545
scope: parka
summary: Keep sign-in and sign-up error code, add regression tests only
why: The suspected hidden auth error did not reproduce, both mappers always fill in a description
date: 2027-01-01
---

- `submit.ts` stores a mapped text, not the raw server `message`: `authRejectionText` falls back when none is named
- unreadable answers go through `authFailureText`, which is never empty
- checked on a real build of both forms with the submit request stubbed
- tests per form cover a missing message, an empty message and an empty body
