---
ticket: none
scope: repo
summary: Load lazy images before full page visual shots
why: Waiting on a lazy image never asked for never ends, so a time cap passed silently and baselines had blank photos
---

- Visual specs of polubinski-dev and kdebek make images eager before `decode()`
- The 8 second cap is gone: an image which never arrives fails the test
- Real visitors were not affected: photos load when scrolled to
- Home baselines with blank avatar or testimonials photo were taken again
- kdebek keeps the wait in one shared e2e helper
