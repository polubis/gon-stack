---
ticket: VYB-1240
scope: parka/knowledge
summary: Move share links state into the event-driven core
why: Review of the share links PR found presentation owning state, fetches and optimistic writes, against the frontend architecture (events, core, UI only presentation).
date: 2026-12-11
---

- knowledge: share state left `presentation/shares-context.tsx` (deleted, `SharesProvider` gone) for `core/`
  - events `LOAD_SHARES`, `CREATE_SHARE`, `UPDATE_SHARE`, `DELETE_SHARE`, `CLEAR_SHARE_DRAFT`, handlers in `core/handlers/shares.ts`, atoms `$shares`, `$sharesStatus`, `$shareDraft`, facade selectors and triggers
  - own write queue (`concatMap`), not the topic `write()` one: sharing never touches topic data, so a share write no longer makes a topic load stale
  - a failed delete returns the row to its old place, not the top of the list
  - the "address taken" draft is keyed by share id (domain), the dialog reopens through an effect in `Modals`
- share tree picker reads reels from the module store (`loadReels`) instead of calling `fetchTopic`; a failed load shows the module toast with retry
- form rules (`validateShare`, date helpers, byte length) moved from `share-dialog.tsx` to `domain/share-form.ts`; the optimistic row builder to `domain/shares.ts`
- share-preview: new `core/` (bus, store, handlers, registry, facade, mediator) and `presentation/context.tsx` replace the `use-open-share` hook
  - `View` and the answer mapping live in `domain/view.ts`; the once-per-visit read is a store flag, so a re-render never counts a second view
- No behaviour change: existing component tests untouched and green; added unit tests for the form rules, the optimistic row and the view mapping
