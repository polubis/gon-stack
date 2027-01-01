---
ticket: VYB-1536
scope: parka/auth
summary: Password reset by an emailed one-time link
why: A user who forgot the password had no way back into the account
date: 2027-01-01
tags: [auth, supabase, security]
---

- Recovery mail links to `/reset-password/#token_hash=...` instead of the Supabase verify address
  - No PKCE verifier cookie, so the link works on another device or browser
  - Token stays in the fragment and is spent only on submit, not by mail scanners
  - An expired or used link is therefore reported when the new password is sent
- Server uses a memory-only Supabase client: signed-in accounts of the browser stay untouched
- A changed password signs the account out everywhere
- Request answers the same for known and unknown addresses
  - Per-address limit (3 in 10 minutes, per Worker isolate) counts both
  - Supabase mail send limit is swallowed, as only existing accounts can hit it
- Hosted project needs the redirect URL and the recovery mail template set by hand
