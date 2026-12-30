---
ticket: VYB-1481
scope: repo
summary: Deploy workflows skip verify on push to main
why: Verify re-ran checks PR CI already passed, adding 4-6 min per parka deploy
date: 2026-12-30
tags: [ci, deploy]
---

- `verify` in deploy-kdebek, deploy-parka, deploy-polubinski-dev runs only on `workflow_dispatch`
- `deploy` runs unless the run is cancelled, when `verify` is `success` or `skipped`: push deploys, manual deploy needs green verify
- Failed or cancelled `verify` or a cancelled run blocks deploy; a skipped `verify` no longer skips deploy silently
- Push to `main` relies on the `main` ruleset (`verify`, `e2e`, `e2e-parka` required) for checks
- Consequence: a PR merged by a ruleset bypass deploys without re-verify; manual dispatch still verifies
