---
ticket: VYB-1503
scope: repo
summary: Every app is a valid decision scope
why: Only parka and uih were allowed, so changes to other apps cost agents failed commits
date: 2026-12-31
---

- `.nitpick/config.ts` builds the project scope pattern from the `apps/*` directories plus `uih`
  - Nested scopes such as `kdebek/privacy` work for every app
- The decision-log template prints the patterns the validator uses, so the two cannot drift
- nitpick references accept `values` that fill `{{value:name}}` placeholders
