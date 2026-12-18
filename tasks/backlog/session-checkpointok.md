## Session checkpointok (legutóbbi felül; régiek → archív)

> 2026-09-10 előtti checkpointok (2026-07-21 → 2026-09-07, 6.9.0 → 6.72.0) + minden lezárt epic-log: `todo-archive.md` § „Archivált 2026-09-10 — todo.md átrendezés".
> 2026-09-10 → 2026-11-11 checkpointok: `todo-archive.md` § „Archivált 2026-11-22 — todo.md frissítés”, B) rész.

**Nyitott tételek az archivált checkpointokból (2026-11-22-i állapot):**
- [ ] **H1–H16 riport-egyeztetés** (2026-09-16 (2) és 2026-09-26): a teendők nyitottak. A 2026-09-16-i R1–R6 tervet az EPIC CA (NEXT) felülírta.
- [ ] **Tech-adósság a Next 16 körből** (2026-10-09): react-hooks 7 finding egyesével, 31 Turbopack trace-warning.
- [ ] **Assets → Share éles böngésző-ellenőrzése** (2026-10-19, 6.124.0): Select → 2 elem → Share; az asset megjelenik, kommentelhető, letölthető.
- [ ] **„Filter to these” éles próbája** (2026-11-02): az első valódi feltöltésnél.
- [ ] **`.thumbs` takarítása törléskor + méretriport** (2026-11-12, 6.129.0, CA 5. pont): a `.thumbs` alatti WebM-ek és stillek törlése, amikor a fájl vagy a share törlődik. Törzs: `todo-done.md`.
- [ ] **Dev-audit: vitest 3 → 4 (major)**, plusz a drizzle-kit és a typescript-eslint lánca (2026-11-23, a 6.132.1 follow-upja): külön feladat, a `dependencies.md` szerint ütemezve. Törzs: `todo-done.md`.
- [ ] **`mm6-deploy`: csak a lockfile `packages` részét hash-elje** (2026-11-23, a 6.132.1 tanulsága, Robi dönt): ma a teljes `package-lock.json` sha256-ja dönt az `npm ci`-ről, így a gyökér-verzió változása is `npm ci`-t indít az élő app alatt; a kézi bump-szabály ezt csak folyamatban kerüli el. Törzs: `todo-done.md`.
