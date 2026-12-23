---
ticket: VYB-1348
scope: repo
summary: Override css-select to 7 and bump selector parser override
why: pnpm audit failed on domutils and postcss-selector-parser, blocking every commit and PR, and no parent release pulls patched versions.
date: 2026-12-23
tags: [security, dependencies]
---

- domutils has no patched 3.x; astro, up to latest, uses latest svgo which pins css-select ^6, itself on domutils ^3
- Override css-select 6 to 7.0.0, built for domutils 4, instead of forcing a domutils major under css-select 6
  - svgo passes its own adapter to css-select; optimize output of repo SVGs and a selector-heavy sample is identical on 6 and 7
  - Drop the override once svgo depends on css-select 7
- @tailwindcss/typography pins postcss-selector-parser exactly, so the existing override went 6.1.5 to 6.1.6
- audit script and ignored advisories are unchanged
