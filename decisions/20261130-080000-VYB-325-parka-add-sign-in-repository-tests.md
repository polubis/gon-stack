---
ticket: VYB-325
scope: parka/sign-in
summary: Cover sign-in repository over msw
why: Sign-in was the only auth module without a repository test, so redirect, rejection and cross-tab announce were unguarded.
date: 2026-11-30
---

- Module picked: sign-in (sign-up already had repository test, other modules covered or in open PRs)
- Added msw test for `signIn`: json body, redirect, rejection message, non-json, network down
- Redirect also announces auth change to other tabs, asserted via public `onAuthChange`
- No production code changed
