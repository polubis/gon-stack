---
ticket: VYB-1323
scope: repo
summary: Add statically built privacy policy page to polubinski.dev
why: Site uses consent-gated analytics and links to external services, so visitors need a policy covering Adrian Połubiński and GreenOn Software activity.
date: 2026-12-20
tags: [legal, ssg, cookies]
---

- New module privacy-policy mirrors kdebek (copy, content, intro, header, main) restyled with polubinski-dev tokens
- Page /polityka-prywatnosci/ is prerendered and picked up by the sitemap, no server code
- Content reflects the real site: no forms, Cloudflare hosting, consent-gated Cloudflare Web Analytics, build-time 4markdown testimonials
- Controller is GreenOn Software Adrian Połubiński, Pileckiego 6/19, 10-693 Olsztyn, NIP 7431899894 (address from 4markdown.com policy, NIP given by owner)
- Contact is e-mail contact@greenonsoftware.com (mailto link) with LinkedIn as alternative
- E-mail correspondence retained 14 days then deleted automatically (owner statement); third-party services keep their own policies
- Copy uses neutral "Administrator" instead of mixed we/us wording
- Footer got a policy link; cookie banner got a policy link and a manual mode so the policy page is readable without the banner blocking it
- Banner link moved the first focus target, so the focus-trap e2e and cookie visual baselines were updated
- Section 7 states Cloudflare processing rests on a data processing agreement, worded like kdebek
