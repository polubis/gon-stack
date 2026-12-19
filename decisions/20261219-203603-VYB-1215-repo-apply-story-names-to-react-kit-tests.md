---
ticket: VYB-1215
scope: repo
summary: Apply story-style test names to react-kit and gap tests
why: react-kit tests used long "works when X, doing Y" names against the short user-story naming rule and repeated a describe block.
date: 2026-12-19
tags: [testing, conventions]
---

- Renamed 170+ tests in 9 react-kit files to short "when X, it Y" story names; same for uih button describe, parka calculator and knowledge shortcuts
- Removed duplicated "Api error normalization" block from use-api tests
- Added eda-store case: a throwing global listener does not stop the next one nor the event
- No production code changed
