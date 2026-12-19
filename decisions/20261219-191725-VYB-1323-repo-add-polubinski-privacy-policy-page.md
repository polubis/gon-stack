---
ticket: VYB-1323
scope: repo
summary: Add statically built privacy policy page to polubinski.dev
why: Site uses consent-gated analytics and links to external services, so visitors need a policy covering Adrian Połubiński and GreenOn Software activity.
date: 2026-12-19
tags: [legal, ssg, cookies]
---

- New module privacy-policy mirrors kdebek (copy, content, intro, header, main) restyled with polubinski-dev tokens
- Page /polityka-prywatnosci/ is prerendered and picked up by the sitemap, no server code
- Content reflects the real site: no forms, Cloudflare hosting, consent-gated Cloudflare Web Analytics, build-time 4markdown testimonials
- Contact is LinkedIn only; no NIP, address or e-mail invented, controller details need owner review
- Footer got a policy link; cookie banner got a policy link and a manual mode so the policy page is readable without the banner blocking it
- Banner link moved the first focus target, so the focus-trap e2e and cookie visual baselines were updated
