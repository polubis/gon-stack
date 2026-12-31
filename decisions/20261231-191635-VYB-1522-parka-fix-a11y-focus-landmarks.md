---
ticket: VYB-1522
scope: parka
summary: Fix focus return, auth main landmark and catalog picker name
why: Keyboard users lost their place and screen readers got no main region and a wrong button name
date: 2026-12-31
---

- A modal opened from a menu takes the menu trigger as opener, since the menu item is gone on close
  - Fixed in the shared focus return hook, so every module shell gets it
- The auth card wrapper is the main landmark of sign-in and sign-up
- The catalog picker name repeats its visible text
  - A failed load reads "Nie wczytano katalogów" instead of "Brak katalogów"
