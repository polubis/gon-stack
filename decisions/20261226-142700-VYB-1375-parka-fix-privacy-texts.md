---
ticket: VYB-1375
scope: parka
summary: Privacy policy and screen state what the app stores on the device
why: The policy omitted parka:device-id, the screen claimed consent gating that does not exist, share links had no policy link
date: 2026-12-26
---

- policy gets a section on `parka:device-id` and the device details saved with expenses and tasks
  - says the device photo opens without sign-in by its address, because the storage bucket is public
  - no retention term or legal basis added, the owner decides
- policy lists the other cookies and browser storage keys the code writes
- privacy screen says tracking and analytics need consent, sign-in, settings and device ID do not
  - gating the IDs behind consent was not chosen, it would change how device recognition and shares work
- share page footer links the policy in a new tab, so the visitor does not reopen a view-limited link
- all Polish legal wording needs owner review
