---
ticket: VYB-1216
scope: repo
summary: Add unit tests for talent-orbit module pages
why: Only home and auth pages had unit tests, so exam, roles, dashboard and organization screens had no behavior coverage against project test conventions.
date: 2026-12-20
tags: [testing, unit-tests]
---

- Area picked because no open PR touches talent-orbit and VYB-1215 only covered react-kit, uih and parka
- 11 new test files: dashboard, exam list/join/question/submitted, roles list/assign/confirmation, organization create/list/confirmation
- Black box via accessible roles and labels, story-style names, no data-e2e selectors
- Covered: headings, links targets, radio groups with one choice at a time, editable fields, current-role badge, keyboard focus on dismiss
- Mobile and desktop markup duplicate text, so tests use getAll where both render
- Source untouched
