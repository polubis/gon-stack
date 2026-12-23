---
ticket: VYB-1218
scope: parka/settings
summary: Align settings tests with conventions and cover gaps
why: Settings tests drove the internal facade, asserted request bodies and DOM internals, and skipped whole behaviours.
date: 2026-12-23
tags: [testing, conventions]
---

- Settings and push flows now render the view and act as a user, not through the internal Provider facade
- Persistence is proven by reopening the view against a stateful msw backend, not by reading sent bodies
- Removed closest() and data-highlighted lookups and a success-notice assertion the UI never renders
- New behaviours: rollback and retry, push hints and failures, theme, links, profile sync, modal dismiss
- Custom sounds e2e split into three stories; fixed sleep replaced by polling built-in vs custom plays
- Shared helpers: settings-backend and push-browser-stub in the module tests folder
- Product code unchanged
