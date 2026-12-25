---
ticket: VYB-1367
scope: parka
summary: Fix flaky Parka e2e waits for app boot and dashboard skeletons
why: Cold app boot outran the 5 s expect default under load, and a 1.5 s stub timer raced the skeleton check
date: 2026-12-25
tags: [e2e, flaky]
---

- Set the Playwright expect timeout to 15 s in the Parka config
  - An `/app/*` page boots in about 2 s idle: 64 chunks, session check with a 1 s minimum, then the view
  - Under load it stayed on the checking screen past 5 s: settings, unread badge, access-tokens a11y
  - One setting covers every spec that opens an app page, not only the ones reported
  - The 1 s minimum of the checking screen is product behaviour and stays
- Dashboard layout test holds the stubbed responses until the skeletons are measured
  - With a 1.5 s timer a slow boot found the skeletons already gone
- Not changed: the accessibility scans still see whatever state an unstubbed screen is in
