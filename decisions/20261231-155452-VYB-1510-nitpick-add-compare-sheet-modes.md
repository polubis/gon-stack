---
ticket: VYB-1510
scope: nitpick
summary: Add compare and sheet modes to the evidence script
why: Workers wrote throwaway scripts to join before and after images and results of several tasks
date: 2026-12-31
---

- `--mode compare` joins two finished images, `--mode sheet` joins any number with one label each
- both take files, not scenarios, because BEFORE is captured on the untouched tree
- each label is a strip above its image, images are never scaled
- page markup lives in `sheet.mjs`, image and video modes keep their code path
- browser tests skip when no Playwright browser is installed, as in the unit test job of CI
