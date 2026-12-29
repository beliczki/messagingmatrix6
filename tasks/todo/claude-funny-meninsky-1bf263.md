## 2026-11-23 — Kreatív-manifest: leírás és kulcsszavak a leadással együtt (TERV, 1. lépcső, Robi go-jára vár)

Kérés (Robi): amikor a Codex a leadást gyártja, adjon mellé egy `manifest.json`-t MC-nként és variánsonként, és a mátrix ebből töltse ki a kreatívok adatait. Döntések: **1. lépcső = manifest + betöltő szkript, felületi változás nélkül**; a `visual_keyword` **csak ott kap értéket, ahol üres**. A `copy_keyword` a headline és a copy kulcsszavai, a `visual_keyword` a vizuális leírás kulcsszavai.

**Megfigyelve (2026-11-23, élő DB, Erste, 3844 aktív kreatív):**
- `visual_keyword`: 3093 kitöltve, ebből 3033 szó szerint a fájlnévben van (kampány-szelet, pl. `BeErste3Q2_personas`), a maradék 60 egy régebbi elnevezés szelete (`MCx_b_BefCast`). Csak a 2026-08-13 előtt létrehozott kreatívokon; a 2026-09-03 óta feltöltött 751 mind üres.
- Az Erste `creativeParsingRules`-ban (config tábla) nincs `visualKeyword` szabály, ezért a feltöltés nem tölti. A régi értékek valószínűleg a régi Erste-forrástábla „Visual_keyword” oszlopából jöttek (`src/lib/import-xlsx.ts:438`); ezt importfuttatással nem ellenőriztem.
- `copy_keyword`: sehol nincs kitöltve (0). Csak az `import-xlsx` írná, a „Visual_description” oszlopból (`:439`), és az MCP `creative_upload` explicit értékként.
- Eddigi forma: egy token, szóköz és vessző nélkül, aláhúzással összefűzve. Képleírásból egyik sem jött; az audit szerint senki nem írt kulcsszót olvasásból.
- REBUILD_SPEC (2026-09-06) §3.4: a `visual_keyword` „Filter taxonomy”, §6.4: a feltöltéskor a fájlnévből auto-parse. A `copy_keyword` jelentését nem írja le. **A döntéssel a `visual_keyword` jelentése kettős lesz:** a régi sorokon fájlnév-szelet, az újakon a vizuális leírás kulcsszavai. Robi így döntött („Csak az üreseket”).

**Touches:** új `src/lib/creative-manifest.ts` (zod-séma + `applyCreativeManifest`), új `scripts/import-creative-manifest.ts` (vékony CLI), a `creatives` hat mezője (`image_text`, `image_description`, `image_read_at`, `image_read_model`, `copy_keyword`, `visual_keyword`) + `updated_at`, és az `audit_log`. Az `import-image-readings.ts`-hez nem nyúlok. Szemantikai modell nincs.

**Door:** a kód kétirányú. Az adat: csak üres mezőt tölt, minden írás auditált (előtte-érték: null); rollback a futás id-listájával, mezőnként vissza nullra.

**A manifest formája (javaslat):**
```json
{ "version": 1, "client": "erste", "source": "codex",
  "groups": [
    { "mc": 101, "variant": "c",
      "image_text": "ERSTE\nSzemélyi kölcsön\n…", "image_description": "…",
      "copy_keyword": "személyi kölcsön, fix kamat, karrierváltás",
      "visual_keyword": "férfi, kávézó, szemüveg, laptop",
      "files": ["ERSTE_SZK_MC101_c_…_n1_1080x1080.png", "…_300x250.png"] } ] }
```
- Egy csoport = azonos adatú fájlok (jellemzően egy MC + variáns + verzió). Ha egy méreten más a szöveg, az külön csoport.
- Párosítás: pontos `file_name` egyezés a kliens aktív kreatívjai között. Ha a talált kreatív MC-je vagy variánsa eltér a csoportétól, nem ír, hanem hibát jelez. Nincs találat vagy több találat esetén is jelez.
- Csak üres mezőt tölt (mind a hatot). `image_read_model = codex-manifest`, hogy látszódjon: „adott”, nem „olvasott”.
- Kulcsszó-forma: 3–6 kulcsszó, kisbetűvel, magyarul, vesszővel elválasztva (Robi még nem hagyta jóvá).

**Prediction:** a száraz futás fájlonként listázza: írandó mezők / már kitöltött, kihagyott mezők / nincs találat / többértelmű / MC-eltérés. Változatlan marad minden kitöltött mező és minden, a manifestben nem szereplő kreatív. Ismeretlen: a Codex leadás-folyamata hol él, vagyis hová kerül a manifest-utasítás.

**Seam:** `applyCreativeManifest(db, clientId, manifest, { dry })`. A 2. lépcső (feltöltés) ugyanezt hívja majd. Integrációs teszt a teszt-Postgresen: üres mezőt tölt; kitöltött `visual_keyword`-öt nem ír felül; ismeretlen fájlt jelez; MC-eltérésnél nem ír; a `dry` semmit nem ír.

**Szeletek:**
- [x] **M1** Zod-séma + `applyCreativeManifest` + integrációs teszt (előbb piros, a modul hiánya miatt). `src/lib/creative-manifest.ts`; `tests/integration/creative-manifest.test.ts` (11 eset: üreset tölt + audit; kitöltött `visual_keyword` és `image_text` marad; az üres string üres; ismeretlen fájl, archivált és más kliensé nem párosul; MC- és variáns-eltérésnél nem ír; variáns nélküli = `a`; többértelműnél nem ír; a `dry` nem ír; második futás nem ír és nem auditál; más kliens manifestje és hibás manifest írás előtt elutasítva), `tests/unit/creative-manifest-schema.test.ts` (7 eset: a kulcsszó-forma, fájl két csoportban, üres lista, rossz verzió, elírt kulcs, nagybetűs variáns).
  - A séma szigorú (`strictObject`): az elírt kulcs (pl. `visual_keywords`) hiba, nem csendes adatvesztés. A kulcsszavak vessző körüli szóközét `a, b, c`-re hozza, mást nem javít.
  - A provenancia (`image_read_at`, `image_read_model`) csak akkor íródik, ha a szöveg vagy a leírás töltődik, és csak ahol üres. Ha a szöveg már olvasott (`kepleltar-v1`) és csak a leírás jön a manifestből, a címke marad `kepleltar-v1`; hogy melyik mező jött a manifestből, azt az audit-sor mondja.
  - Egy éles futás egy tranzakció, a párosított sorok `FOR UPDATE` zárral; a lekérdezés a manifest fájlneveire szűr, nem a teljes táblára.
- [x] **M2** `scripts/import-creative-manifest.ts <manifest.json> [--client erste] [--dry]`, fájlonkénti sorral (tölt / marad / nincs találat / többértelmű / MC-eltérés) és összesítővel. Éles futásnál a manifest mellé írja a rollback-listát (`<manifest>.import-<kezdés UTC>.id-lista.txt`, vesszővel elválasztott id-k, ahogy a `patch-mc-export.ts --ids` olvassa); a kezdés a DB órája. **Megfigyelve a teszt-Postgresen** (`mm6_test`, nem az élő DB): a száraz futás 2 írandót, 1 MC-eltérést, 1 többértelműt, 1 nincs találatot listázott, és 0 audit-sort írt; az éles futás 2-t írt 2 audit-sorral, a kitöltött `visual_keyword` (`BeErste3Q2_personas`) maradt; az újrafuttatás 0-t írt; `--client telekom` és a hibás manifest írás előtt hibával kilépett (exit 1, a zod-hibák mezőnként).
- [x] **M3** A formaleírás a Codexnek (Robi: a repóban, a séma mellett): `src/lib/creative-manifest.md`. A szerződés a zod-séma; a fájl a rövid utasítás és egy példa.
- Ellenőrzés (2026-11-23): typecheck 0 hiba; `npm run lint` 0 hiba (146 figyelmeztetés, mind régi fájlokban; az öt új fájlon 0); unit + integrációs suite 123 fájl, 1148 teszt zöld (`mm6-test-pg`). Az élő DB-hez ez a munka nem nyúlt.
- [ ] **M4** Az első valódi leadáson: száraz futás → Robi go → éles.
- Bump: nincs, amíg csak szkript használja (tooling); a 2. lépcső (feltöltés) minor lesz.

**Eldöntve (Robi, 2026-11-23, a kódolás előtt):** a kulcsszó-forma 3–6 kulcsszó, kisbetűvel, magyarul, vesszővel elválasztva, és a betöltő ellenőrzi (ami eltér, azt a séma elutasítja); a Codex-utasítás a repóban él, a séma mellett; a manifest a meglévő `image_text` / `image_description`-t sem írja felül, csak üreset tölt. Lehetséges folytatás: a meglévő kreatívok kulcsszavai a már leolvasott `image_text` / `image_description`-ből, egy szöveges Codex-menettel, ugyanezzel a manifesttel.

**Review (M1–M3, 2026-11-23):**
- *A jóslat bevált* a teszt-Postgresen: a száraz futás fájlonként listázta az írandó és a kihagyott mezőket, a nincs találatot, a többértelműt és az MC-eltérést, és nem írt semmit; az éles futás csak üres mezőt töltött, a kitöltött mezők és a manifestben nem szereplő kreatívok változatlanok.
- *Az integrációs teszt elsőre zöld lett* a modul megírása után (előtte a modul hiánya miatt volt piros), ezért a viselkedés-esetek pirosát külön nem láttam. A tesztek várt értékei literálok a tervből, nem a kódból számolva.
- *Diff-review:* önellenőrzés a terv ellen (kétirányú ajtó, csak új fájlok, az app nem importálja). Az `import-image-readings.ts`-hez nem nyúltam.
- *Nyitva:* a rollback kézi lépés (az id-lista + az audit `before` értékei), szkript nincs rá. Az M4 (első valódi leadás: száraz → Robi go → éles) Robira vár. Bump nincs (csak szkript használja).
