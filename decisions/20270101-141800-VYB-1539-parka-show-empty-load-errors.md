---
ticket: VYB-1539
scope: parka
summary: Every failed load shows its error state, also without a message
why: A failure body without a message stored an empty text and screens treated it as no error
date: 2027-01-01
tags: [errors, ux]
---

- Add `loadErrorMessage` in `shared/errors`, with the fallback text first used in the time module (VYB-1531)
- Use it in every load handler that fills a screen error, so the stored text is never empty
  - Time module switches to the same helper, behaviour unchanged
- `errorMessage` keeps its `Unknown error` fallback for its other callers
- Notifications load more no longer refires without end after such a failure
