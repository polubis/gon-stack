---
ticket: VYB-1225
scope: repo
summary: Align paker and react-kit tests with conventions and close gaps
why: Shared libraries had high line coverage but weak behaviour, type and interruption checks
date: 2026-12-30
tags: [testing, conventions]
---

- area is packages/paker and packages/react-kit, no earlier run added behaviour coverage there
- queries moved to roles and labels, console spies and rxjs handlers are cleaned up in hooks
- shared async helpers live in react-kit `src/__tests__/support.ts`, outside the build
- wrong-type checks no longer run at runtime to assert that bad values get stored
- new behaviour: retries, superseded and aborted requests, reset, nesting, derived stores, event args
- product code unchanged; found defects reported, not fixed
  - eda-store cannot type event arguments, so those tests take `unknown` args
