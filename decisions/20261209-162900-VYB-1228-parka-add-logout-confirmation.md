---
ticket: VYB-1228
scope: parka/auth
summary: Confirm dialog before signing out one account or all accounts
why: One tap on the drawer logged the user out instantly, so an accidental tap dropped the session.
date: 2026-12-09
---

- drawer buttons now open `LogoutDialog` stacked over the drawer (URL modal ids `logout`, `logout-all`), same pattern as delete dialogs
- single dialog names the account email, all-accounts dialog warns every account is signed out
- request fires only on "Wyloguj"; "Anuluj" or Escape leaves the session untouched; buttons disabled while request runs
- failure closes the dialog and shows the existing error toast with retry
- tests: unit for cancel, single confirm, all confirm; real-backend e2e clicks confirm
