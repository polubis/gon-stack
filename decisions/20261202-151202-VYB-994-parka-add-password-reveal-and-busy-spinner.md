---
ticket: VYB-994
scope: parka/sign-in
summary: Password reveal toggle and busy spinner on auth forms
why: Sign-in and sign-up gave no loading indicator on submit and no way to check a typed password, against ux rule 3 and good form practice.
date: 2026-12-02
---

- New shared PasswordInput (eye toggle, aria-pressed, labels Pokaż hasło / Ukryj hasło) built on ClearableInput trailing slot
- ClearableInput got dictation prop; PasswordInput sets false so a revealed password never gets the mic button
- Sign-in and sign-up submit show Loader2 spinner and aria-busy while pending; label Chwila… kept
- Left alone: dead "Nie pamiętasz hasła?" link points to sign-in itself, needs reset flow, backlog
- Left alone: cookie banner covers form on 320 px, hides dismiss under sm
- Added unit tests for PasswordInput and sign-in view; video proof at 8 viewports, 5 attached to task
