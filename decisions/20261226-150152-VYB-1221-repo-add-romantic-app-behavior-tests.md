---
ticket: VYB-1221
scope: repo
summary: Align romantic-app tests with conventions and cover behavior
why: One test file covered one module, leaned on a snapshot and request internals, and server, auth, landing and chat had no tests.
date: 2026-12-26
tags: [testing, conventions, msw]
---

- area is apps/romantic-app, outside parka, talent-orbit preferences and recently aligned areas
- snapshot and in-handler request assertions removed, behavior is asserted through the screen and HTTP responses
- server procedures tested through API route handlers with msw as Supabase and a cookie jar as the browser
- native form pages assert what the browser would post, by capturing the submit event
- chat mock backend is made deterministic by fixing Math.random
- e2e trimmed to real-browser journeys, field-level behavior moved down the pyramid
- e2e stays on role selectors because typed data-e2e ids would need production changes
- product code unchanged; found defects reported on the task, not fixed
