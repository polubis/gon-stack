---
ticket: VYB-1543
scope: parka/expenses
summary: Hide the no-categories state while the categories load failed
why: A failed categories load showed "Nie masz jeszcze kategorii" under the error card
date: 2027-01-01
---

- the new expense form gets a categoriesFailed flag from the load error state
- with a failed load the form shows only the error card with retry, no empty state
- a successful load with zero categories still shows the empty state
- retry after an error loads the categories again, the error card goes away
- shared expense form default is false, edit and recurring forms unchanged
- not covered: recurring form still shows the empty state under a load error
