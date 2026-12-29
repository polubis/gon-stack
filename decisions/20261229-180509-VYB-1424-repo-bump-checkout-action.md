---
ticket: VYB-1424
scope: repo
summary: Bump actions/checkout to v7.0.1
why: v4 is three majors behind
date: 2026-12-29
---

- v4.4.0 -> v7.0.1 in PR CI and deploy workflows, pinned by commit SHA
- v5 needs runner 2.327.1+, v6 moves persisted credentials to a separate file, v7 is ESM
- v7 blocks fork PR checkout for pull_request_target and workflow_run, neither trigger is used
- Deploy workflows first run on merge
