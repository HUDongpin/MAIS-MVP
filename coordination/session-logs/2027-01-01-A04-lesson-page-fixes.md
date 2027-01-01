# A04 session log: Lesson page fixes

- owner: Claude Code session, for the repository owner
- branch / worktree: `claude/lesson-page-fixes-20270101` / `.worktrees/lesson-page-fixes`
- baseline: `main` at `eaf605ea6`
- target PR: https://github.com/HUDongpin/MAIS-MVP/pull/363
- creation date: 2027-01-01
- expected closeout date: 2027-01-08
- scope: California K-G5 units follow the curriculum list instead of sorting by id, including in saved databases; open units no longer show a padlock; California menus say "Grade 1" instead of "P1"; lesson headings take their unit number from the same list as the menu.
- evidence: new tests for the unit order, saved databases, padlocks, grade names and heading numbers. The affected `lesson-world-menu` end-to-end tests pass on desktop and mobile after updating their outdated setup (4 units, parental consent, expected-user header).
- scope, second round: plain unit names on the Lesson page for K-G5; the Grade 1 story and number-line figures open on numbers the practice questions do not use; on phones the map introduction waits for "Open the full map", so the lesson starts about 430px down instead of 680px; withdrawn lessons in saved data no longer appear in the Lesson page menu.
- known on the baseline too: three failures in `scopedLessonContext.test.ts` and `userStoreDomainBoundaries.test.ts`.
- release note: the topic order is part of the stored lesson catalog, and `learnerAuthority.ts` rejects a catalog published from a different source version. Check that the catalog is republished if `HK_MATH_LEARNER_AUTHORITY=independent` is in use.
