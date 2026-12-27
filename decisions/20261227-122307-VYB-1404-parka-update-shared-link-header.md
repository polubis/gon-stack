---
ticket: VYB-1404
scope: parka/knowledge
summary: Use the app header on shared links, saved-to note inside the card
why: The top of a shared link had weak hierarchy and a loose line about where progress goes
---

- Shared link reuses ScreenHeader, eyebrow "Udostępnione", brand row names only "Parka"
  - Screen readers still hear "udostępnione materiały" there, the eyebrow is decorative
  - Password, locked and error screens keep the full brand line
- Link limits sit in one labelled list under the header, absent for a link without limits
- Saved-to note is a footer inside the progress card, via an optional footer of Summary
  - Account marks follow the sign-in, anonymous ones are keyed to one browser and never moved
- While marks load an unseen copy of the card sizes the skeleton, so nothing below moves
