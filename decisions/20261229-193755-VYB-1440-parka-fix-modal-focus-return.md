---
ticket: VYB-1440
scope: parka
summary: Return focus to the opener when a category modal closes
why: URL modals have no Radix trigger, so closing one left keyboard focus on the page body
date: 2026-12-29
tags: [accessibility, focus, modals]
---

- useFocusReturn remembers what was focused on mount and restores it on close, else focuses the top modal
  - wired into the categories, time and knowledge ModalShell, which host the category forms
  - focuses without scrolling, so the scroll to a saved row is not fought
- toast focus return now shares the same fallback helper
- other trigger-less dialogs are unchanged
