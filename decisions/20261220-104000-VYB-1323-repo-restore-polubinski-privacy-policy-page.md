---
ticket: VYB-1323
scope: repo
summary: Restore polubinski.dev privacy policy page, fix CSS layer order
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
- Banner link moved the first focus target, so the focus-trap e2e was updated
- Section 7 states Cloudflare processing rests on a data processing agreement, worded like kdebek
- Redo of ff895041 reverted for a broken-looking layout; root cause was CSS cascade, not the page
- Home index.css is emitted before the Tailwind entry once a second page exists, so its `@layer components` came first and sat below `base`; button reset then wiped `.primary-button` (dark buttons, 2px shorter preferences dialog)
- Fix: home index.css declares `@layer properties, theme, base, components, utilities;` first; e2e guards the accept button color
- Preferences baselines stay untouched; only the 4 cookie banner baselines changed, deliberately, because the banner now shows the policy link (taller by about 34px)
- CI failed on an unrelated parka run: Radix FocusScope 0ms unmount timer fired after jsdom teardown (unhandled Event TypeError in catalogs-flow); parka setup now yields one timer tick after each test
