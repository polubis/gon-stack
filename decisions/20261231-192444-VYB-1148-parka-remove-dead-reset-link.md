---
ticket: VYB-1148
scope: parka/sign-in
summary: Remove the dead password reset link from sign-in
why: The link pointed back to sign-in itself and no password reset flow exists yet
date: 2026-12-31
---

- The link is removed instead of hidden behind a flag; a reset flow brings it back with a real target
- The auth screen loses its slot between the form and social buttons, which only held this link
