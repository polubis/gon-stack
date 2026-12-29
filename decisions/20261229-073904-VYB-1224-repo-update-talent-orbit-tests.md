---
ticket: VYB-1224
scope: repo
summary: Cover talent-orbit authoring modules with behavior tests
why: Knowledge bank, concept, question, test and notes report pages had no unit tests
date: 2026-12-29
---

- area picked for no behavior tests at all; polubinski-dev, nitpick and romantic-app were done last
- one test file per page, queries by role, label and visible text, no data-e2e selectors
- responsive duplicates compared by distinct link targets through a shared `link-targets` helper
- existing exam, roles, organization and dashboard assertions moved off DOM traversal and length checks
- e2e accessibility specs of these modules left unchanged and not run
- product code unchanged; static radios, counters and unlabeled fields reported, not fixed
