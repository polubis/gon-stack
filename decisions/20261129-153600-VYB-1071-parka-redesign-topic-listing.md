---
ticket: VYB-1071
scope: parka/knowledge
summary: Rework topic listing like finance rows with more menu
why: Topic rows had extra padding, tags and an expander; finance listing is flush, click-to-act with a more menu.
date: 2026-11-29
---

- Row now flush with bottom border, shows title, x/y reels, study day, progress bar only; tags and chevron gone
- Click on row starts the course (reel viewer); more menu holds edit, reels, reset progress, delete
- Pokaż więcej centered, opens modal with all topics of the catalog (topics URL modal)
- Removed small plus in the topics card header; add stays in main Dodaj menu
- Menu item style shared from knowledge add-menu; menu open state in URL stack per list scope
- Tests updated to new menu flow, added fold and modal test; e2e locators moved to the more menu
