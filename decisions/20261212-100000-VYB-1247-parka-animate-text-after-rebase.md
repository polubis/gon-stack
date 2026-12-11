---
ticket: VYB-1247
scope: parka/period-control
summary: Rebase typed period and catalog text onto the new main
why: Main moved on (layout folds, number input, catalog loader); the typed text had to keep working with the catalog picker loading skeleton.
date: 2026-12-12
supersedes: 20261211-141500-VYB-1247-parka-animate-period-catalog-text
---

- Rebased onto fresh main, one conflict in the knowledge catalog picker
  - main side wins: loading skeleton kept; typed name renders in the label span only when not loading
- Behavior of the earlier entry unchanged: typed one-line period and catalog text, reduced motion swaps at once
