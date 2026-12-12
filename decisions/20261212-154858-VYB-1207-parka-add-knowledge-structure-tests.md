---
ticket: VYB-1207
scope: parka/knowledge
summary: Align knowledge tests with conventions and cover structure flows
why: Tags, catalogs, categories, filters drawer and add menu had no tests of their own, and one test used a data-e2e selector.
date: 2026-12-12
tags: [testing, knowledge]
---

- area reviewed as a whole: apps/parka/src/modules/knowledge/__tests__
- new user-story flows through msw backend: tags, catalogs, categories management, filters drawer, add menu keyboard
- reel-viewer status now read via accessible dialog description instead of data-e2e selector
- extended lessons, learning, repository, store, shortcuts, live-refresh with edge cases and rollbacks
- shared openList helper in render-knowledge.tsx
- finding, not fixed: reelTitle fence skip is dead code, backticks are stripped before the check
