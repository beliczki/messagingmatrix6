## Lezárt roadmap-tételek (a `todo.md` NOW és NEXT részéből, áthelyezve 2026-11-23)

### ~~Box deploy — 6.83.0~~ — **✅ DEPLOYOLVA (2026-09-11)** — törzs: `todo-archive.md` „Archivált 2026-11-22” A)

### M12 — Mátrix szűrő-pillek: kijelölt érték a pillben + product tag a sor/oszlop-fejléceken (user, 2026-09-10)
Apróságok, screenshotból (`/matrix`, Product + Status `multi-pill`):
- [x] **M12.1 (✅ KÉSZ, 6.83.0, 2026-09-10)** 1–2 kijelölésnél a `multi-pill__badge` a **kijelölt értékeket** írja ki (`HK, SZK`), 3+-nál marad a szám (tooltipben az értékek). Nem prop, hanem **alapviselkedés** minden `MultiPill`-en (Product, Status, Size, Platform, Type, DimensionGrid) — egy `describeSelection()` dönt, nincs call-site logika. Sorrend az **opció-lista** szerint, nem a Set (=klikk-)sorrend szerint; az opciók közül eltűnt, de kijelölt érték a végére kerül és **számít** (perzisztált szűrő, ami tényleg rejt sorokat). 6 unit teszt.
- [x] **M12.2 (✅ KÉSZ, 6.88.0, 2026-09-12 — a D6-ban)** Ha **több product** van kijelölve, az **audience oszlop-fejléc** és a **topic sor-fejléc** elejére (a név elé) **product tag** kerül, hogy látsszon melyik termékhez tartozik. Vizuál = a draft-kártya `tag-chip drafts-tile__product` pillje (sötét `bg-slate-800 text-white`, `text-[10px]`) — reuse, ne új család. **Minden density-ben ott legyen, a dense-ben is.** Egy product kijelölésnél (vagy szűrő nélkül, ha egy termék látszik) nem kell.

### ~~D — Design tab kör: capsule · fontok · ikonkészlet · cobrand · navigáció~~ — **✅ LESZÁLLÍTVA (6.88.0, 2026-09-12)** — törzs: `todo-archive.md` „Archivált 2026-11-22” A)



### ~~D6–D8 — a második kör (user, 2026-09-12): fejléc-product-tag · navigáció + brand-hely · mátrix Type-szűrő~~ — **✅ D6 + D7 KÉSZ, D8 ELVETVE** — törzs: `todo-archive.md` „Archivált 2026-11-22” A)


### ~~D8 — Mátrix „Type" szűrő a Creative Library mintájára~~ — **ELVETVE (user, 2026-09-12: „Q3-at dobjuk el")** — törzs: `todo-archive.md` „Archivált 2026-11-22” A)



### ~~P — Preview-generálás a Creative Library jobb toolbarjából~~ — **✅ KÉSZ (6.87.0, 2026-09-12)** — törzs: `todo-archive.md` „Archivált 2026-11-22” A)




### ~~M1 — Matrix „Color by"~~ — **KIVEZETVE (user, 2026-09-10)** — törzs: `todo-archive.md` „Archivált 2026-11-22” A)

### M7 — Custom-CSS beszúró chipek az MC-editorban — **✅ KÉSZ (6.83.0, 2026-09-10)** — törzs: `todo-archive.md` „Archivált 2026-11-22” A) (a Classes-sor összecsukásának kis ötlete is ott)

### ~~M8 — Creative Library size filter csoportosított dropdown~~ — **KIVEZETVE (user, 2026-09-10)** — törzs: `todo-archive.md` „Archivált 2026-11-22” A)

### ~~MCP token-scope #3: `draft`~~ — **✅ KÉSZ (6.84.0, 2026-09-12)** — törzs: `todo-archive.md` „Archivált 2026-11-22” A) (a nyitott `scope`-döntés: TECH-ADÓSSÁG)
