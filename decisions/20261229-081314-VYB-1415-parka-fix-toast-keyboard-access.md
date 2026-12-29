---
ticket: VYB-1415
scope: parka
summary: Toast Retry and close join the Tab order of the top modal
why: Modal focus trap kept keyboard users from retrying or closing an error toast (reproduced in Chromium)
---

- Tab past the last control of the top modal enters the toasts, past the last toast returns to the first control; Shift+Tab mirrors it.
- Rejected hotkey (F6/F8): undiscoverable, no hint in UI.
- Rejected moving toasts into each dialog: per-modal wiring, stack must stay one shared body container.
- `toast-focus.ts` stops `focusout` into the toasts at `body`, before the Radix trap on `document` pulls focus back.
- Toast leaving while focused returns focus to where it came from, else to the top modal.
- Escape unchanged: closes the top modal, also from a toast. No toast or no dialog: nothing intercepted.
- App update banner has the same gap; left out of this task.
