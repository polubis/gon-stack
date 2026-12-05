---
ticket: VYB-1159
scope: parka/access-tokens
summary: Add extend action with date picker for MCP tokens
why: Owner needs to move a token expiry to a chosen later day without rotating its secret or recreating it.
date: 2026-12-05
---

- New `POST /api/mcp-tokens/:id/extend/` takes `expiresAt` (ISO) and moves the expiry there, secret stays.
- Validation: date must be in the future and after current expiry (400 otherwise). Paused token (resume first) and never expiring token get 409.
- Przedłuż button opens a modal with date input, min = later of today and current expiry, default = one ttl ahead. Picked day means end of that local day.
- Button shown only for active or expired token with an expiry; hidden when paused or never expiring.
- No optimistic update, row busy until server answers, error toast with retry. No confirmation: not destructive.
- Pre-commit audit failed on new minimatch advisory, override bumped to 11.0.10.
