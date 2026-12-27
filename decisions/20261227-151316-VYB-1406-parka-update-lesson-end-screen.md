---
ticket: VYB-1406
scope: parka/knowledge
summary: Redesign the lesson end screen with unread and finished states
why: The end screen claimed completion with unread reels and showed many buttons of similar weight
date: 2026-12-27
---

- One summary block holds the verdict, the progress ring, what is left and the last-lesson message
  - Unread reels give a neutral "Koniec rolek", all read gives the success look with a check icon
  - No progress kept shows only the lesson length
- One primary button: mark all while unread, otherwise next lesson
  - The last lesson once read has none, previous and repeat stay secondary
- Secondary buttons share a row while unread, so marking all does not move the lesson list
  - Below 30rem they use smaller text to stay on one line
- Header reads "Podsumowanie" and the footer jump button "Przejdź do rolki", so the verdict is said once
  - The live region still announces the verdict
- Reel counts use Polish plural forms
