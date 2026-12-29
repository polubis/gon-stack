---
ticket: VYB-1424
scope: repo
summary: Upgrade actions/checkout to v7.0.1
why: Latest major runs on the node24 action runtime with fork PR checkout guard
date: 2026-12-29
tags: [dependencies, ci]
---

- actions/checkout v4.4.0 -> v7.0.1, pinned by commit SHA in all four workflows
- breaking notes do not apply: no pull_request_target or workflow_run, no git auth after checkout
- only input used is fetch-depth, unchanged
- PR CI runs the new pin before merge, deploy workflows use the same step
