---
ticket: none
scope: parka/finance
summary: Show the period in the finance header, selector only in filters
why: The header lead word said little, and the period selector took a row above the cards
date: 2027-01-02
---

- Header reads "Finanse" plus the period, in place of "Twoje/Wasze Finanse"
  - A month of the current year goes without the year
  - A long period pans, with reduced motion it ends in an ellipsis
  - Smaller than other screen titles (30 px, 36 px from `lg`), picked from four mocked sizes
- Period control removed from the page, it stays in the filters panel
- Filters button shows on every section, Przychody and Inwestycje offer only the period
- Panning text moved to shared `PanText`, used by the header and the period control
- Only finance changed for now
