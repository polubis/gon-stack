---
ticket: VYB-1544
scope: parka
summary: One Polish fallback for failures without a message
why: Saves, uploads and dashboard widgets showed English "Unknown error" in a Polish UI
date: 2027-01-01
---

- `errorMessage` falls back to the text `loadErrorMessage` already used
- `loadErrorMessage` is now the same function, so the two cannot drift; callers unchanged
- `react-kit` `useApi`/`useForm` also say "Unknown error", parka does not use them, left as is
