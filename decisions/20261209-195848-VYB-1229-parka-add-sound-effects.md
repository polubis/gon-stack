---
ticket: VYB-1229
scope: parka/sound-effects
summary: Add decoupled sound effects with settings section
why: Audible feedback on create, edit, delete and assistant changes without touching any feature module.
date: 2026-12-09
---

- New `shared/sound-effects` module: WebAudio synth, no binary assets, one distinct sound per kind
- Zero coupling: wraps `fetch` and classifies successful data writes by method (POST create, PUT/PATCH edit, DELETE delete)
- Assistant changes reuse the existing data-changes stream (`watchDataChanges`) for the `external` kind
- Audio unlocks on first pointer or key gesture; before that effects are skipped silently
- Prefs in localStorage `parka:sounds`: master, per kind, during dictation; all on by default
- Dictation detected via the `dictation:` modal id in the URL, so dictation code stays untouched
- Settings gets a `Dźwięki` card; turning a kind on previews its sound
- Silent areas: auth, push, settings, uploads, suggestions, read-all, progress
- Trade-off: prefs are per browser, not synced to the account
