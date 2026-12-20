---
ticket: none
scope: repo
summary: Revert the three latest main commits (VYB-1323, VYB-1215, VYB-1324)
why: Owner asked for a full revert of today's merges after the polubinski-dev layout looked broken; history keeps all three for a later redo.
date: 2026-12-20
tags: [revert]
---

- Reverted ff895041 VYB-1323 polubinski-dev privacy policy page, footer link, cookie banner link and baselines
- Reverted 79b46674 VYB-1215 react-kit and uih test renames
- Reverted 76607a83 VYB-1324 parka task row progress and priority icon cues
- Original decision entries of the three commits removed by the revert; originals stay in git history
