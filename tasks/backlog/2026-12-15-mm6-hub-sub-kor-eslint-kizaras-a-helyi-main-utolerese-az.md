## 2026-12-15 — mm6 hub: sub-kör, eslint-kizárás, a helyi main utolérése, az SZK-terv behozva (KÉSZ; Robi: „2 ok … 4 igen 5 igen”)

Robi döntései (2026-12-15, a hub öt pontjára):
- 1 nem: a tabla-uj-sorok marad, időnként frissíti a táblát;
- 2 ok;
- 3 nem: a landing-szöveg session marad, mert Robi be akarja fejezni;
- 4 igen;
- 5 igen.

- [x] **eslint:** a `.claude/worktrees/**` bekerült az `ignores`-ba (`615b868`). Előtte 529 hiba, 872 figyelmeztetés és 3:52 futásidő, a hibák mind worktree-másolatokból. Utána 0 hiba, 136 figyelmeztetés és 9 s. A jóslat 0 hiba és 136 figyelmeztetés volt, ez bevált.
- [x] **A helyi main utolérése.** A main checkout 3 committal az origin mögött volt: a 4. szelet élő futásainak naplója és a CA folytatási tesztje, 12-01-én pusholva. Fast-forward a `5f1f37f`-re; a `creative-field-run.test.ts` 20/20 zöld. A hub korábbi lelete („hiányzik a mainből”) ezért téves volt, a helyi, elavult mainből jött.
- [x] **SZK rounded-frame terv:** a `63a423d` (a `great-jang-e48b68` worktree-ből) a `93d0736`-ban van. Mindkét oldal a fájl végére fűzött hozzá, ezért ütközött; a szakasz a fájl végére került, egy eredet-sorral. A tabla-uj-sorok nem commitolt „mc-export 12” terve érintetlen maradt, és egyik commitba sem került be.
- [ ] **request-body-limit teszt.** A nem követett `tests/integration/api/request-body-limit.test.ts` ma is 14/18 piros, ugyanúgy, mint az S0-nál 11-23-án. Ezért nem commitoltam; a fájl követetlenül marad a main checkoutban.
  - **Lelet:** a fenti „kérés-törzs méretkorlát” szakasz S2, S3 és S4 pipáját a `f1fda2ce` (Shares előnézet, 11-24) tette ki, kód nélkül. A `limitBody` és a `maxToolInputElements` sehol nincs a git-történetben, csak a terv szövegében. Az nginx-limit (S1, S1b) él, az app-szintű limit nincs meg.
  - Robi dönt: nyissuk-e újra az S2–S4-et, külön sessionben.
- Push nincs: a main ezzel a committal együtt 3 committal jár az origin előtt. Bump nincs, mert egyik változás sem érinti a futó appot.
