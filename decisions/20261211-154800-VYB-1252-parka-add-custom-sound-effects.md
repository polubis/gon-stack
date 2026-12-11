---
ticket: VYB-1252
scope: parka/settings
summary: Add custom sound effects uploaded in settings
why: Effects were fixed and only switchable; users want their own short sounds per interaction, applied at once and removable.
date: 2026-12-11
---

- Storage: IndexedDB in the browser (db `parka-sounds`), not Supabase Storage
  - sound prefs are already per browser in localStorage, so no account sync is promised
  - no migration, RLS, upload endpoint or server copy of user audio; simpler and more private
  - indexedDB blocked (private mode): sounds live in memory until reload
- Limits: mp3, mp4, m4a only, max 256 KB (short cue plays often), empty and undecodable files refused; checked by pure `validateSoundFile` plus a real decode
- Playback: decoded `AudioBuffer` per kind replaces the synth notes for that kind; other kinds keep the default; same switches, overlap guard and dictation rules apply
- Upload: applied and previewed at once (optimistic), rolled back with an error toast (code `SOUND_*`, retry on save failure) when saving fails
- Delete: confirm dialog says the default sound will be used; dialog lives in the URL modal stack
  - `ConfirmDialog` moved from access-tokens to `shared/ui` with e2e ids as props, reused by sounds
- UI: upload/replace and remove icon buttons per effect row, file name and size line, skeleton while saved sounds load
- Not done: dictation row has no own sound (it previews `create`); no cross-device sync
