---
ticket: VYB-1468
scope: parka/a11y
summary: Dictatable fields stop at a length limit
why: Fields without maxLength accepted unlimited dictated or typed text
date: 2026-12-30
---

- Shop, payment method and recurring name use 100, the limit of the remembered values the server stores
- Product name uses 200, the only server bound for it (scanned receipt items)
- Quiz answer uses the reel body limit, an accepted answer is part of the reel
- Task and icon searches use 100 like the finance and knowledge searches, they never reach the server
- Profile name stops at 100, picked by the owner, on the field and in the settings endpoint
- A longer name stored earlier is kept and resent with the settings, the endpoint refuses only a changed one
- No migration added: a direct Supabase write under RLS can still store a longer profile name
- Expense and recurring values got no server check, longer writes are still accepted outside the UI
