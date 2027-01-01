---
ticket: VYB-1542
scope: parka/categories
summary: Keep category changes made while the list read is in flight
why: A late list read replaced the list and hid a category saved in the meantime
date: 2027-01-01
---

- first load and live reload share one read which records ids changed while it runs
- for those ids the local state wins, the read fills in everything else
- merged by id, so a category the read already holds shows once and a deleted one stays deleted
- rejected: merging only additions, a late read would bring back deletes and old names
- not covered: a write already pending when a read starts
