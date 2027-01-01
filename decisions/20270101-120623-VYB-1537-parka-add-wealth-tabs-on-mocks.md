---
ticket: VYB-1537
scope: parka/finance
summary: Income and investment tabs on an in-app mock
why: The finished UI has to be agreed on before the backend is built
---

- Finance has 3 tabs (Wydatki, Przychody, Inwestycje); the prototype's Przegląd tab is gone
- the tabs are always on, by owner decision of 2027-01-01, overriding the task's "off in production"
  - production users see the invented mock data and nothing they enter is saved
  - the mock's query params work in production too, on the visitor's own page only
- the wealth repository is the only mock: `fetchWealth` and `saveChange`, which the backend work replaces
  - query params `wealth-delay`, `wealth-data=empty`, `wealth-fail=load,save,delete` show every state
- one `Change` union and one commit handler: pending writes are layered over confirmed data
  - a failed write rolls back only itself
- a form spins on submit and closes on success; its change shows behind it then, or at once if closed early
- shared Toast shows successes only with `showSuccess`, other modules stay silent
- income sources are managed in one list modal; the prototype's monthly toggle on the income form is gone
- deleting a source keeps its received incomes as one-off ones
- withdrawals lower both the worth and what was paid in
