---
ticket: VYB-1240
scope: parka/knowledge
summary: Add share links to the knowledge module with a public preview
why: Owners need to give others read-only access to chosen catalogs, lessons and reels without an account or the app shell.
date: 2026-12-10
---

- Data: `knowledge_shares` plus `knowledge_share_items` (catalog, lesson or reel per row, composite FKs cascade); migration `20261210090000`
  - a catalog pick shares everything inside incl. later additions, a lesson pick all its reels, a reel pick one reel
- Password: bcrypt (`crypt`/`gen_salt('bf', 10)`) inside the database, never readable by any role; 5 wrong tries lock the link for 5 minutes; limits 8 chars and 72 bytes
- Limits: optional expiry and view cap combine, the first one hit ends access; only a successful open counts as a view
- Anonymous read is one `security definer` function `knowledge_share_open` granted to `anon`; no service key, anon has no table access
- API: new `/api/knowledge/shares/` (owner CRUD) and `/api/share/open/` (public, no cookies); no existing endpoint, rule or MCP tool changed or added, MCP has no share tool (test)
- Public page `/share/<slug>/`: one static page, slug read in the browser, data fetched client-side; middleware serves the shell via the `ASSETS` binding for any slug
  - `noindex` meta, `X-Robots-Tag`, `no-referrer`, `no-store`; left out of the sitemap through a new optional `sitemap` option of `createAstroConfig`
- UI: "Udostępnione" in the add menu opens the list; form with unchecked nested tree, optimistic writes, toasts, delete confirmation, deep links
- Not shared: reel pictures and clips (private bucket, no signing without a session); only text is shown
- Trade-off: unknown address and password-required differ by design, a guessable custom address reveals that it exists; random addresses are 64-bit
- Tests: 69 pgTAP checks, unit and component tests for contracts, procedures, selection logic, dialogs and preview, real-backend e2e for the journey and stranger attacks
