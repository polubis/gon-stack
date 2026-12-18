---
ticket: VYB-1281
scope: parka/knowledge
summary: Fix lesson touch scroll when opened over the full list
why: The lesson viewer had no overlay, so the list popup underneath held the scroll lock and cancelled finger scroll in the lesson.
date: 2026-12-18
tags: [knowledge, touch, scroll]
---

- Cause: Radix Dialog scroll lock lives in Dialog.Overlay; ReelPlayer had none, the list popup lock cancelled touch outside its frame
- Fix: invisible fixed overlay in ReelPlayer, same pattern as PickerScreen
- Earlier run could not repro because it only scrolled the list, never the lesson opened from it
- Add real-finger (CDP touch) e2e on real backend: list, open lesson, swipe text down and up
- Side find: time attachment viewer has same gap, backlog VYB-1283
