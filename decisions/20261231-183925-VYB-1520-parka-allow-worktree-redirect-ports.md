---
ticket: VYB-1520
scope: parka
summary: Allow any localhost port in local auth redirect list
why: Worktrees run on their own ports and the list named only 4321 and 4325
date: 2026-12-31
---

- `additional_redirect_urls` in local `config.toml` holds `http://localhost:*` for the confirm and callback routes only
- reported failure did not reproduce: GoTrue 2.200 accepts any port on the `site_url` hostname, so behaviour is unchanged
- the list now allows worktree ports by itself, also if `site_url` or that shortcut changes
  - proven with `site_url` pointed at another host: old list sent the worktree port there, new list did not
- `registerAndConfirm` now requires the confirm link to land on the origin the sign-up ran on
- production Supabase settings are not touched
