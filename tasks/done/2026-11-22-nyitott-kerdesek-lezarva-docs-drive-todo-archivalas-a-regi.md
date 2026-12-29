## 2026-11-22 — Nyitott kérdések lezárva; `docs/` → Drive; todo archiválás; a régi MinIO volume (TERV, Robi jóváhagyására vár)

Robi (2026-11-22): „szándékos volt, mérlegeljük, nem kell flex webm, open működik, mini mehet törlésre kukába a régi mini IO volume, maradjon, csináljuk a docs mozgatást és frissítsük archiváljuk a todo-t”.

### Lezárva (Robi döntése, 2026-11-22)
- A 3 MC288a sor törlése szándékos volt.
- Flex-WebM változat nem kell.
- A `?open=` élesben működik (Robi kipróbálta).
- A `.claude/settings.local.json` széles wildcardja marad.

### Mit érint
- **Szemantikai modell:** nincs. Ez dokumentum- és tárhely-szervezés, az app viselkedését nem érinti. Szabály: a globális „Repo = code, Drive = documents” (2026-10-16), és az AGENTS.md „Meaning” és „Where plans live” része.
- **A) `docs/` → Drive:** kétirányú ajtó. Az eredetik a Kukába mennek, onnan visszahozhatók. A Drive egy rclone mounton (`gdrive:`) át íródik.
- **B) todo archiválás:** kétirányú (`git revert`).
- **C) a MinIO volume törlése:** **egyirányú.** A `docker volume rm`-nek nincs kukája, a 7,9 GB végleg eltűnik.
- **D) npm-audit ág:** a jegyzet átvétele kétirányú. Az ág commitja (`378caa3`) a törlés után még a reflogban marad.

### A) `docs/` → Drive (26 fájl, megnézve 2026-11-22)
| Hova | Mi |
|---|---|
| `~/GoogleDrive/Data/MessagingMatrix/mm6-docs/` (új) | 12 .md: REBUILD_SPEC, MM6_PURPOSE_STATE_CAPABILITIES, MM6_MCP_E2E_TEST, PLATFORM_STRUCTURE_FILES, REPORT_RECONCILIATION_STUDY, SZALLASHU_DEMO_STUDY, TELEKOM_DEMO_STUDY, TENANT_FORK_STRATEGY, ICON_SET_STUDY, BUGHUNT_2026-08-25…, mc-collisions.md, variant-splits.md. Plusz a `mc-collisions.html` és a 2 AdForm-képernyőkép (jpg). |
| `~/GoogleDrive/Data/ERSTE HU/_messagingmatrix.ai/mm6-docs/` (új) | 9 xlsx: az ERSTE „15 March” mátrix, Creative rep 04 és 05, Erste_Vallalkozo, adfrom_current_SZK_feed, erste-SZK-feed v1-27 és v1-28, orphan-mcs, mc-export. |
| Kukába, másolás nélkül | `MM6_SYSTEM_OVERVIEW.md`: bájtra azonos a Drive-on lévővel (`cmp`). `~$ERSTE….xlsx`: 165 bájtos Excel-zárfájl. |

- **Miért új almappák:** az rclone mount a Google Sheeteket 0 bájtos `.xlsx`-ként mutatja, és a MessagingMatrix gyökerében már van egy natív Sheet ugyanazzal a névvel, mint az ERSTE „15 March” fájl. Új mappában nem lehet névütközés.
- **Menet fájlonként:**
  1. `cp -p`, aztán `cmp`.
  2. A Drive connectoron ellenőrzöm, hogy a fájl ott van és a mérete egyezik. Ez bizonyítja a feltöltést, nem csak az rclone cache-t.
  3. Ezután megy az eredeti a `~/.Trash`-be.

  A `docs/` üresen és gitignore-olva marad.
- **Repo-hivatkozások, fájlonként:**
  - `AGENTS.md`: a meaning-dokumentumok útvonalai, a `docs/` mondat és a REBUILD_SPEC sor;
  - `tests/README.md` (2 sor), `scripts/recon/README.md` (1 sor);
  - `src/app/_icons/core-map.ts` (csak komment).
- **A scriptek nem változnak:**
  - a `gen-*` scriptek továbbra is a `docs/`-ba írnak, az most munkamappa;
  - az `import-erste`, a `reimport-media` és a `seed-keywords` kapcsolóval kapja az xlsx útvonalát;
  - az `import-erste-sample`-nek nincs ilyen kapcsolója, és az alapútvonala megszűnik. Ez egy 2026-05-ös, régi script.
- **Memória:** `reference_spec.md`, `reference_docs_dir.md`.
- **Előrejelzés:** a `src/`-ben nincs olyan futásidejű olvasás, ami a `docs/`-ból olvasna (`grep`: csak a core-map.ts kommentje). Útvonal nélkül a fenti scriptek „file not found” hibát adnak. A `tsc` nem változik.

### B) todo.md: frissítés és archiválás (most 3585 sor, az archív 6173)
- **B0, Robi dönt.** A másik session EPIC CA részei 2026-11-20 óta nincsenek commitolva. Az egyik a 201. sornál van (+72 soros terv), a másik a 2010. sornál (a régi R-terv fejléce „FELÜLÍRVA”). A 2010-es abban a 2026-09-16-os szakaszban van, amit archiválnék.
  - **Ajánlás:** a saját nevükön, külön commitban commitolom őket („docs(todo): EPIC CA terv, 2026-10-27, jóváhagyásra vár — másik sessionből”), és csak utána archiválok.
  - **Alternatíva:** a 2026-09-16-os „Ügynökségi riportok” szakasz a todo-ban marad, amíg az a session nem commitol.
- **B1, archívba szó szerint** (a végére, „Archivált 2026-11-22” fejléc alá):
  - minden checkpoint 2026-11-12 előttről (most a 478–3198. sor);
  - a roadmap lezárt tételeinek törzse (✅, KIVEZETVE, ELVETVE: Telekom instance, Box deploy 6.83.0, D Design tab, D8, P, M1, M7, M8, MCP draft scope); a fejlécük és egy pointer marad;
  - a D) pont npm-audit jegyzete.

  Ellenőrzés: egy script összeveti a kivett szöveget az archívba írttal, és a kettőnek egyeznie kell.
- **B2, frissítés:**
  - „Jelen állapot (2026-09-10)” → 2026-11-22: a 6.132.0 fut mindkét tenanton;
  - az archivált rész nyitott tételei egy-egy soros pointerrel a roadmapbe kerülnek: H1–H16 riport-egyeztetés (R1–R6-ot az EPIC CA felülírta), react-hooks és Turbopack tech-adósság, a „Filter to these” éles próbája;
  - a D) pont két nyitott javaslata;
  - kipipálom, ami kész: a 6.131.0 bump és deploy, a BlackFriday Refresh, a két S4 commit, és a C) után a MinIO;
  - a fenti „Lezárva” döntések.
- **AGENTS.md:** az archív leírása („2026-04 → 2026-07, ~4000 lines”) az új állapotra frissül.
- **Előrejelzés:** a todo.md kb. 700–800 sor lesz, és egy nyitott tétel sem tűnik el pointer nélkül.

### C) A régi MinIO volume — VÉGLEGES törlés
Box B, csak olvasva, 2026-11-22:
- `supabase-mm6_mm6-minio-data`: 7,9 GB a `/`-n, 2026-06-28-án jött létre.
- Egyetlen konténer sem hivatkozik rá (`docker ps -a --filter volume=`). A `supabase-mm6-minio` konténer a bind mountról fut (`/mnt/HC_Volume_104001329/minio`).
- Kulcsonkénti összevetés: a régiben 22 754 objektum van, az élőben 22 862. **A régiből egy sem hiányzik az élőből.** A régibe 2026-10-31 óta semmi nem írt.
- A `/` most 68%-os (25G/38G), utána kb. 47% lesz.

Teendők:
- [ ] `docker volume rm supabase-mm6_mm6-minio-data`. **Ennek nincs kukája,** a „kukába” itt végleges törlést jelent.
- A compose fájl még deklarálja a `mm6-minio-data:` volume-ot (83. sor), de egy szolgáltatás sem csatolja. Egy `docker compose up` legfeljebb egy üres volume-ot hozna létre. Nem nyúlok hozzá.
- Utána: `df`, a MinIO `/minio/health/live` 200-at ad, a `/login` 200-at ad mindkét tenanton.
- Az infra-map 169. sorát (rollback-pont) a gazdája frissíti: a Learning sessionnek jelzem.

### D) npm-audit ág (`claude/festive-galileo-ac1dfd`) — mérlegelés
- Egyetlen commit van rajta (`378caa3`, 2026-11-04), csak `tasks/todo.md` +36 sor, kódváltozás nincs. Ez az npm audit elérhetőségi vizsgálata, amit a CA a 3182. sorban 2026-11-06-ra kért. Eredménye: a zod élesben csak auth után érhető el; egy belépett felhasználó vagy egy `full` token egyetlen kéréssel OOM-ba viheti a saját tenantja folyamatát; a többi csomag nem érhető el.
- 12 committal le van maradva a main mögött.
- **Ajánlás:** nem git-merge. A jegyzetet szó szerint átveszem a B1-gyel, a két javaslatát (kis fix, illetve JSON-méretkorlát) a roadmapbe teszem, aztán törlöm a worktree-t (tiszta) és a helyi ágat.
- **A mai állapot:** a sérülékeny verziók még futnak. Helyben ezek vannak fent: `zod 4.4.1`, `body-parser 2.3.0`, `qs 6.16.0`, `fast-uri 3.1.8`, `ip-address 10.7.3`, és a `package-lock.json` a 6.128.3 óta nem változott. A kis fix (`npm update …`, zod `^4.6.6`) egy függőség-patch deployjal együtt, ezért külön feladat.

### Szeletek
- [x] **S1** B0: az EPIC CA részek külön commitban, ha Robi így dönt.
- [x] **S2** A: másolás, `cmp`, Drive-ellenőrzés, Kuka; a repo-hivatkozások egyenként; memória.
- [x] **S3** B és D: archiválás az ellenőrző összevetéssel, frissítés, az npm-audit jegyzet átvétele; a worktree és az ág törlése.
- [x] **S4** C: a volume törlése, utána ellenőrzés.
- [x] **S5** Commit: `AGENTS.md`, `tests/README.md`, `scripts/recon/README.md`, `core-map.ts` (komment), `todo.md`, `todo-archive.md`. Push csak Robi go-jára. Bump nincs, mert ez doksi és tooling.
- A CA-review nem kell: egyik felsorolt kategóriába sem esik. Ha Robi kéri, a C) előtt kérek.

### Review (2026-11-22) — Robi: „Mehet, törléssel”
- **S1:** az EPIC CA két része `de31a8c`-ben, a tartalmuk változatlan. A working tree-ben ezután csak a saját változásaim maradtak.
- **S4, MinIO:**
  - `docker volume rm supabase-mm6_mm6-minio-data` lefutott, a törlés előtt 0 konténer használta.
  - A `/` 68%-ról (25G) 46%-ra (17G) ment le.
  - Utána: a MinIO `/minio/health/live` 200, az erste és a telekom `/login` 200, az élő tárolóban 22 862 objektum (ugyanannyi, mint előtte).
- **S2, `docs/`:**
  - 24 fájl került a két új `mm6-docs/` mappába, mindegyiknél `cmp` egyezés. A Drive API-n mind a 24 fájl megvan egyező mérettel, duplikátum nincs.
  - A 26 eredeti a `~/.Trash/mm6-docs-2026-11-22/` mappában van.
  - **Menet közben:** a `cp -p` az rclone mounton (macfuse) xattr-hibát adott, és az xlsx-eknél a tartalmat sem írta végig. A fájlokat `cat`-tel újraírtam, és csak ezután jött a `cmp` és a Drive-ellenőrzés.
  - Repo-hivatkozások: `AGENTS.md`, `tests/README.md`, `scripts/recon/README.md`, `core-map.ts` (komment).
  - Memória: `reference_spec.md`, `reference_docs_dir.md`, `MEMORY.md`.
- **S3, todo:**
  - 3674 → 773 sor a scripttel, ezzel a review-val együtt kb. 810. Az archívba 2965 sor került (most 9137 sor).
  - A script minden tartomány első és utolsó sorát ellenőrizte, és bizonyította, hogy a kivett sorok sorrendben, egyezően az archívban vannak.
  - **Eltérés a tervtől:** a Telekom instance szakasza a todo-ban maradt, mert élő szabály van benne (a `../mm6-telekom` worktree és a G2/G3 routing). Ehelyett a D6–D8 szakasz ment, mert mindhárom tétele lezárult.
  - A nyitott tételek mutatói: „Session checkpointok” (H1–H16, Next 16 tech-adósság, Assets → Share éles ellenőrzés, „Filter to these”), TECH-ADÓSSÁG (npm audit két javaslata, MCP `scope` check constraint).
  - A 3064–3070. sor (share nézet linkben) nem nyitott, a 6.126.0 leszállította.
- **D:** az npm-audit jegyzet az archív C) részében van, szó szerint. A worktree tiszta volt, eltávolítottam; a `claude/festive-galileo-ac1dfd` ág törölve (`378caa3`, a reflogban még megvan).
- **Tanulság (javaslat):** az rclone mountra `cp -p` helyett `cat src > dst` és `cmp` kell; ez most a `reference_docs_dir` memóriában van. Ha gyakran kell, egy kis `scripts/`-mentes shell-függvény a Drive-ra másoláshoz. Robi dönt.
