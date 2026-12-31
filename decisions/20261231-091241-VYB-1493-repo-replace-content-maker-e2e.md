---
ticket: VYB-1493
scope: repo
summary: Real editor E2E replaces the placeholder spec
why: The only E2E asserted true, so dependency bumps of the editor went unchecked
date: 2026-12-31
---

- Specs cover editor load without page errors, typed text reaching the markdown, frontmatter round trip through source view
- Editor gets one wrapper with data-e2e content-maker:editor, ids are typed per module and unioned in src/__e2e__
  - MDXEditor internals are third party, so they are reached by accessible roles and names, not by own ids
