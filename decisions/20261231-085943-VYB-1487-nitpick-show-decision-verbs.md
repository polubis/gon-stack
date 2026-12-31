---
ticket: VYB-1487
scope: nitpick
summary: Template and hook error list every allowed slug verb
why: Verbs showed only as a cut list on hook failure, costing commit attempts
date: 2026-12-31
---

- `decision-log-template.md` lists all verbs
- Validator error prints the full list, not the first 6
- Test compares template list with the error list, so they cannot drift
  - Chosen over generation: nitpick refs are static files
