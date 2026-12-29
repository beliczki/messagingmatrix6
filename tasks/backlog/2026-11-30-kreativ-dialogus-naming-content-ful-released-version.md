## 2026-11-30 — Kreatív dialógus: Naming/Content fül, released version; kulcsszavak és Headline a share szűrőben (TERV, review kész)

Robi kérése (2026-11-30, a 332c n4 dialógusa és a q8kq share legördülője alapján):
- A Released version minden kép- és videókreatívnál mutassa az nX-et (itt n4).
- Két fül, mint a DCO MC editorban: **Naming** és **Content**.
  - Naming sorrend: Brand | Product; Type | Released version; Template (teljes sor); MC number | MC variant; Drive link; Comment.
  - Content: Visual keyword, Copy keyword, A képről olvasva.
- A **Visual keyword** a kép kulcsszava („kosárlabdás zsákol”). A **Copy keyword** a szöveg kulcskifejezése („15M Ft nagyobb terveidhez”), nem a teljes főcím. „És így mindegyiknél.”
- Share legördülő: a „Keyword” szekció neve legyen „Keyword & Keyphrase”, és legyen külön **Headline** szekció. Robi szerint a Headline a képről olvasott szöveg mindig a második sora.

**Touches:**
- `CreativeDetailDialog.tsx`: a `MediaEntityDialog` `renderForm`-ja; az asset dialógus nem változik.
- `creatives.visual_keyword`, `creatives.copy_keyword`; a Headline helye nyitott (D1).
- `share-filter-sources.ts`, `share-filter-suggestions.ts`; a share-ek snapshotja.
- Spec: `REBUILD_SPEC.md` §3.5 (a `copy_keyword`, `template` és `banner_version` csak fel van sorolva, jelentés nélkül), §6.x dialógus-fejléc (880. sor: a mező címkéje „Released version”, a szegmensek a fájlnév `_nN`-jéből, „nem a kézzel írt `banner_version`”), §21 (a kiadott verzió = a PMMID `-n_` = a kreatív fájlnevének `_nN`-je). A fájl dátuma 2026-11-27, a 2026-11-30-i share-szűrő változások előtti: azokról elavult lehet (Codex).
- Headline, keyphrase és image_text: a spec nem ismeri. Szemantikai modell nincs.

**Megfigyelt (élő DB, 2026-11-30):**
- **Released version.** A dialógus mezője a kézzel írt `banner_version`.
  - 3113 Erste kreatívon van értéke: 3109-nél egyezik a fájlnév `_nN`-jével, 4-nél `02` vs `2`.
  - 2026-09 óta minden feltöltésnél üres (862 kreatív). A feltöltés soha nem tölti ki (`CreativeLibrary.tsx:485`, MCP `creative_upload`); régen csak az XLSX-import „Version” oszlopa töltötte.
  - A fejléc n1/n2/n4 gombjai a fájlnévből olvasnak, ezért mutatják az n4-et, a mező viszont üres.
- **Headline = 2. sor?** A ma írt 849 kreatívból 676-nál a 2. sor a főcím. 173-nál a 2. sor a termék neve, és a főcím csak a 3. sorban van: „Kiemelt személyes vagyonkezelés” (81), „Személyi kölcsön” (≈80), „Munkáshitel” (12), „Most Személyi Kölcsön” (18). Tehát nem mindig.
- **„A képről olvasva” = a régi adattábla description-je?** Nem.
  - Az adattábla „Visual_description” oszlopa az importban a `copy_keyword`-be ment (`import-xlsx.ts:439`), és mind a 4036 kreatíven üres.
  - Az „A képről olvasva” gépi olvasás (`image_text` + `image_description`): képleltár 3530, a mai olvasásaim 145.
- **Mostani `visual_keyword`.**
  - 3100 kreatíven fájlnév-szelet (`BeErste3Q2_personas`, `calculator_mockup_auto`…).
  - A ma írt 849-en a teljes főcím, ezeket most át kell rendezni.
  - A `copy_keyword` mindenhol üres.
- **Méret.** 3976 aktív Erste kreatív, 752 fájl-tő.
  - 99 tőnek (301 kreatív) nincs leírása: ezeket előbb el kell olvasni a képről.
  - 120 tőben a méretek leírása eltér egymástól.

**Door:**
- **Kód:** kétirányú (`git revert`, push, deploy).
- **Séma (3. szelet):** additív, nullable `creatives.headline`. A visszaút: az oszlop marad, csak a kód megy vissza. A `DROP COLUMN` nem visszaút: feltöltés után adatot töröl, és eltöri azt a tenantot, amelyik még az új kódot futtatja.
- **Élő adat (4. szelet) és share-snapshotok (5. szelet): egyirányú** (Codex). Blast radius: 3976 aktív Erste kreatív három mezője (`headline`, `visual_keyword`, `copy_keyword`) és a share-ek nyilvános oldala. Az audit before-értékei ettől még nem tesznek kétirányúvá. A visszaállítás egy tesztelt, ütközést figyelő eljárás (lent), és az élő futás előtt kész.
- **Kifelé:** a kliens-exportban a `visual_keyword` oszlop jelentése megváltozik (fájlnév-szelet → képi kulcsszó). Robinak a következő export előtt szólni kell.
- Tervezési review: Codex + Chief Architect. Minden deploy előtt minor bump.

**Prediction:**
- A 332c n4 dialógusa Naming fülön nyílik, a Released version mezőben `n4`. A Content fülön a Headline, a képi kulcsszó, a copy keyword és az olvasás.
- A q8kq legördülőjében „Keyword & Keyphrase” (képi kulcsszavak + kulcskifejezések) és „Headline” szekció van.
- Nem változik: az asset dialógus, a mentés/autosave/ütközés útja, a share tokenek nyelve, a telekom kreatívok.
- Ismeretlen: a 99 olvasatlan tő tartalma; hány sor ütközik az írásnál.

**Seam:** `releasedVersion`, `filterSuggestions` / `shareFilterSources` (tiszta függvények); a `CreativeDetailDialog` render; a kreatív PATCH route és az MCP `creative_update` (integráció).

**Adat-szabály (Codex: a méretek közt nem másolok vakon):**
- A `headline` kreatívonként jön, a kreatív saját olvasásából. A tő közös értékét csak ott kapja meg, ahol az benne van a kreatív saját `image_text`-jében (normalizált összevetés). Ha nincs benne: ⚑, kézi döntés.
- Ahol nincs főcím, `NULL` marad: nem üres string, nem kitalált szöveg.
- Ellenőrző példák a száraz futásban:
  - 332b n2 1080x1080 → „…a céljaid…”, a többi öt méret „…az álmaid…”;
  - 419a–d (12 kreatív) → `NULL`.
- Visual és copy keyword tövenként csak ott, ahol a tő kreatívjai egyeznek (azonos főcím, nem ⚑ leírás); máshol kreatívonként.

**Konkurencia (Codex):**
- A verzió-CAS csak azt az írót látja, amelyik emeli a `version`-t. Kettő nem emeli, pedig szerkeszthető kreatív-mezőt ír:
  - `src/lib/creative-manifest.ts:222`: `visual_keyword`, `copy_keyword` és az olvasás, pont a 4. szelet mezői;
  - `scripts/import-image-readings.ts:119`: `image_text`, `image_description`, ebből olvassa a 4. szelet a főcímet.
- **Mechanizmus:** a kreatív-író nem emeli a verziót, ezért egy közbeeső írását a CAS nem látja.
- **Testvér, ma is élő:** a dialógus autosave-je ütközés-jelzés nélkül felülírja egy manifest-import kulcsszavát, ha a felhasználó közben ugyanazt a mezőt szerkeszti: a dialógus a verzióval ment, és a manifest-import után a verzió ugyanaz.
- **Javítás (3. szelet):** mindkét író `version = version + 1`, `WHERE version = <olvasott>`; ütközésnél kihagy és listáz. Piros teszt: manifest-import után egy régi verzióra írt `updateCreative`. Ma átmegy, a javítás után elutasítja.
- `drive-resolve.ts` is verzió nélkül ír. A 4. szelet mezőihez nem nyúl, de a mappa-kötése (`:302`) a `driveFolderId`-t írja, amit a dialógus is szerkeszt (Codex): ugyanaz a mechanizmus, **halasztott testvér**. Itt egy kommentsor jelzi, a javítás külön feladat.
- A futás alatt egyik import sem fut. Csak kézzel indíthatók: sem a `package.json`, sem a `DEPLOY.md` nem hívja őket.

**Visszaállítási eljárás (a 4. szelet előtt kész és tesztelt):**
- Minden élő írás `updateCreative`-vel megy, audit before-értékkel és futás-azonosítóval.
- Kreatívok: `scripts/restore-creative-fields.ts`, a magja tesztelhető függvény.
  - A futás audit soraiból mezőnként visszaírja a before-t, de csak ahol a mező mostani értéke az, amit a futás írt.
  - Máshol nem nyúl hozzá, ütközésként listázza.
  - Ő is `updateCreative`-vel, CAS-sal ír.
- Share-snapshot: a teljes before-metadata az audit sor `before`-jében. Visszaírás csak akkor, ha a mostani metadata az, amit írtunk (md5).
- Integrációs teszt a teszt-DB-n:
  - írás → visszaállítás → az eredeti;
  - írás → közbeeső szerkesztés → a visszaállítás azt a sort kihagyja.

**Azonos token két kindból (Codex):**
- A `tokenFor` a `product`, a `keyword` és az új `headline` értékét ugyanúgy, szabad szövegként írja. A dedup az első elemnél megáll, így hogy az opció melyik szekcióba kerül, az elemek sorrendjén múlik.
- Ez ma is megtörténhet, ha egy termék neve és egy kulcsszó egyezik.
- Szabály: egy opció, a `KIND_ORDER` első kindjában. A szám ugyanaz, mert a token ugyanaz.

**Tesztek (előbb pirosan, a seamen):**
- **1. szelet:**
  - `releasedVersion`: `_n4` a fájlnévben, `banner_version` NULL → `n4`; `02` vs `_n2` → `n2`.
  - Dialógus komponens-teszt: Naming → Content → Naming váltás után a szerkesztett érték megmarad és mentésre kerül; a Released version csak olvasható.
- **2. szelet:**
  - a címke „Keyword & Keyphrase”;
  - `copyKeyword` opció és free-text találat;
  - régi snapshot (nincs `copyKeyword`/`headline`): nem dob, nem ad üres opciót;
  - minden opció száma = amit a rács mutat a választás után (`shareFilterSources` + `parseSearchQuery`, ugyanaz, mint `ShareGallery.tsx:443`);
  - azonos token két kindból → egy opció, a `KIND_ORDER` szerint.
- **3. szelet (integráció):**
  - a PATCH-elt `headline` megmarad és emeli a verziót;
  - régi verzió → elutasítva;
  - MCP `creative_update` írja, `list_creatives` visszaadja;
  - telekom kliens nem látja és nem írja az erste kreatív `headline`-ját;
  - a migráció útja;
  - a manifest-író verziót emel (ma piros).
- **4. szelet:** a visszaállítás integrációs tesztje.

**Szeletek és sorrend.** Minden deploy előtt:
- lint, typecheck, unit + integration teszt;
- verzióemelés Robi szavára;
- deploy **előbb telekom, aztán erste** (`DEPLOY.md`);
- kattintás mindkettőn.

- [x] **0. Manifest kulcsszó-forma (D5).** A `creative-manifest.ts` zod-sémája és a `creative-manifest.md` utasítása: egy kifejezés, egy sor; a „3–6 kisbetűs kulcsszó” szabály kikerült. Egységteszt előbb pirosan Robi két példájával (3 piros → zöld); az integrációs teszt mintája egy-egy kifejezés, a „hibás manifest” esete többsoros kulcsszó. Typecheck, lint, teljes vitest (143 fájl, 1387 teszt) zöld. Csak az ágon van, a main-be Deploy A-val megy.
- [x] **1. Dialógus + `releasedVersion`.** (e474392)
  - Naming/Content fül a DCO `tab-bar` mintájára, Robi sorrendjében.
  - Released version a `releasedVersion(creative)`-ből, csak olvasható.
  - Exportok (Codex 2. kör): a `gen-mc-export.ts:451` a `releasedVersion`-t írja. A `patch-mc-export.ts` a `banner_version`-t **ellenőrzi**, nem írja. Átmenet: a lapon álló érték akkor jó, ha a tárolt `banner_version` (régi lap) vagy a `releasedVersion` (új lap). Teszt egy valódi munkafüzet-patch-csel: régi üres lap átmegy, új lap átmegy, más érték elutasítva.
  - A fájl-adatok a fülek alatt maradnak.
  - Kész: a `TabBtn` közös komponens lett (`_components/TabBtn.tsx`, a `MessageEditor` is ezt használja); a `MediaEntityDialog` új `formTabs` propja; az export-ellenőrzés közös helperben (`src/lib/mc-export-columns.ts`). Tesztek: `released-version` (3), `mc-export-columns` (7, kézzel épített xlsx-szel), `creative-detail-tabs` komponens-teszt (5).
- [x] **2. Share szűrő, headline nélkül.**
  - „Keyword & Keyphrase” címke;
  - a `copyKeyword` facet és free text;
  - az azonos-token szabály.
  - Kész: `SnapshotCreative.copyKeyword` opcionális (régi share-ben nincs a kulcs). Élő adat: az erste 39 és a telekom 1 kreatívos share-jének első kreatívjában már ott van a kulcs, mert a snapshot a teljes sort tárolja. Az azonos token a `KIND_ORDER` korábbi kindjába kerül, az elemek sorrendjétől függetlenül.
  - Tesztek: 3 piros → zöld (címke, copy keyword, azonos token). Védőtesztként eleve zöld: régi snapshot és „minden opció száma = amit a rács mutat”.
- [x] **Ellenőrzés a Deploy A előtt.** Typecheck és lint hiba nélkül; teljes vitest 146 fájl / 1406 teszt zöld. Kattintás a dev appon nincs:
  - a dev app bejelentkezést kér (Robié);
  - a share oldal minden megnyitása növeli egy élő share `view_count`-ját, és archivált share-ben nincs kreatív.
  - Ezért a kattintás a deploy után.
- [x] **Deploy A** (0 + 1 + 2): `6.142.0` (`7464ed3`), Robi szavára („Yes, Deploy A”, 2026-11-30). Az ág fast-forwarddal ment a main-be, push.
  - Telekom 14:41 UTC, erste 14:43 UTC; mindkettő 1 s a karbantartó oldal mögött. Nincs `npm ci`, migráció és sablon-változás. Visszaállítási pont `b048198` (6.141.0). Logok a dobozon: `d1420-<tenant>-*.log` (+ `.mem`), legkisebb szabad memória 972 / 1162 MB.
  - Utána mindkettőn: HEAD `7464ed3`, `6.142.0`, pm2 online, újraindítás +1 (7 → 8), nincs új hibasor, nem maradt `.next-old` / `.next-build`, `/login` 200, `/_next/image` 404.
  - Share 200: erstén egy archivált share-en, a `view_count` nem változott (7). Telekomon kihagyva: nincs archivált share, a nézés növelné a számlálót.
  - Kattintás az erste élő appban (Robi Chrome-ja, csak olvasás): MC332c n4 dialógusa a Naming fülön Robi sorrendjében; a Released version `n4`, szürke. A Content fülön a Visual keyword, a Copy keyword és „A képről olvasva”. Írás nem történt: 0 audit sor.
  - A share legördülőt élesben nem néztem (`view_count`), csak komponens-teszt fedi.
  - Látható az élőben: a Visual keyword ma a főcímet tartja (a 2026-11-30-i q8kq írás), a Copy keyword üres. Ezt a 3–4. szelet rendezi.
- [x] **3. Headline mező (D1).** A Headline szekció a szűrőben ide tartozik, mert az oszlopon múlik.
  - `0020` migráció a `0019`-re, main-ből generálva, integrációs teszttel;
  - WRITABLE_FIELDS, API, MCP `creative_update`/`list_creatives`, McpTab próza;
  - a Content fülön szerkeszthető;
  - `headline` kind és free text a share szűrőben;
  - az `import-xlsx.ts:439` megfeleltetés kikerül;
  - a két író (`creative-manifest.ts:222`, `import-image-readings.ts:119`) verziót emel, és a WHERE-ben `client_id` is van (CA). Piros teszt mindkettőre: régi verzióra írás elutasítva; telekom-id sor kihagyva.
  - **Kész (2026-11-30, commit, push nélkül).**
    - Séma: `0020_lying_tattoo` (`ALTER TABLE "creatives" ADD COLUMN "headline" text`), main-ből generálva; a migráció útját teszt fedi (`creatives-headline.test.ts`). Visszaút: az oszlop marad, csak a kód megy vissza.
    - Írás: `headline` a WRITABLE_FIELDS-ben; a PATCH és az MCP `creative_update` írja, verziót emel, régi verzióra 409, telekom nem látja és nem írja. A `creative_update` leírása megnevezi a három szövegmezőt. A McpTab prózája nem sorol kreatív-mezőt, nem kellett változtatni.
    - Dialógus: a Content fülön első mező a Headline; a dashboard-szalag típusa is megkapta.
    - A két író az `updateCreative`-en megy (mechanizmus: a kreatív-író a verziózár és a tenant-szűrés mellett írt). Az `updateCreative` ehhez a gépi olvasás mezőit is átveszi (`CreativeReadingInput`), a kérésből továbbra sem írhatók.
      - Manifest: a `FOR UPDATE` zár alatt a CAS nem bukhat el; ha mégis, dob, és az egész futás visszagörgetődik. Piros volt: a verzió 1 maradt.
      - Képleltár: a párosítás és az írás `src/lib/image-readings.ts`-be került, hogy tesztelhető legyen. A közben módosult sort kihagyja és listázza (`conflicts`), más kliens sorát akkor sem írja, ha az átadott sorok között van. Mindhárom teszt piros volt.
      - A manifest telekom-esetét a meglévő teszt („…nor another client's”) már fedte, az eleve zöld volt: az olvasás kliensre szűr.
      - Maradék közvetlen írók: `drive-resolve.ts:308` (halasztott testvér, kommentsor jelzi), `:195` (csak `driveCheckedAt`, kézzel nem szerkesztett), `scripts/apply-variant-actions.ts` (verziót emel, kliensre szűr, CAS nélkül), `scripts/fix-mc130-broken-filename.ts` (egyszeri).
    - Share szűrő: `headline` kind, „Headline” szekció a „Keyword & Keyphrase” után, a kreatív free textjében is; régi snapshot `headline` nélkül nem dob.
    - `import-xlsx`: a „Visual_description” → `copy_keyword` megfeleltetés kikerült; a Copy_keyword nevű oszlop továbbra is tölti.
- [x] **Robinak Deploy B előtt** (CA): a `visual_keyword` export-oszlop jelentése változik. A 4. szelet után a `patch-mc-export` a 4. szelet előtti lapokon a `visual_keyword`/`copy_keyword` ellenőrzésén elbukik: azokat újragenerálni kell, nem patchelni.
  - Jelezve a Deploy B kérdésében (2026-11-30); Robi utána adta a „Yes, Deploy B”-t.
- [x] **Deploy B** (3): `6.143.0` (`bd529be`), Robi szavára („Yes, Deploy B”, 2026-11-30). Az ág fast-forwarddal ment a main-be, push.
  - Előtte: a dobozon mindkét tenant HEAD-je `7464ed3` (visszaállítási pont, 6.142.0); disk 61%, 2,3 GB szabad memória; erste `templates/` tiszta; a release-ben nincs `templates/`- és lockfile-változás. Élő DB: 20 alkalmazott migráció (utolsó 0019), `creatives.headline` nem létezett.
  - Migráció 16:49 UTC, a telekom checkoutból (`git pull`, majd `npm run db:migrate`): 21 migráció, `headline` text, nullable, minden érték NULL. Log: `d1430-migrate-*.log`. Visszaút: az oszlop marad, csak a kód megy vissza (nincs `DROP COLUMN`).
  - Telekom 16:50 UTC (2 s a karbantartó oldal mögött, legkisebb szabad memória 614 MB), erste 16:52 UTC (1 s, 1092 MB). Nincs `npm ci`. Logok: `d1430-<tenant>-*.log` (+ `.mem`).
  - Utána mindkettőn: HEAD `bd529be`, `6.143.0`, pm2 online, újraindítás +1 (8 → 9), az error log üres, nem maradt `.next-old` / `.next-build`, `/login` 200, `/_next/image` 404.
  - Share 200: erstén az archivált `cf_cU6mgoWil`, a `view_count` nem változott (7). Telekomon kihagyva, mint a Deploy A-nál.
  - Az élő appban nem kattintottam: a Headline mezőt és szekciót csak a tesztek fedik. Amíg a 4. szelet nem fut, minden `headline` üres, így a share legördülőben a Headline szekció még nem jelenik meg.
- [ ] **4. Adat (752 tő, 3976 kreatív).**
  - Előtte kész:
    - a visszaállítás és a tesztjei;
    - friss kontextusú review (implementáció + security) a 4. szelet scriptjéről, az 5. szelet overlay-éről és mindkét visszaállításról (Codex).
  - Írás csak `updateCreative`-vel, ad-hoc SQL nélkül (CA). Soronként egy tranzakcióban: before-olvasás, CAS-írás, `writeAudit`. A visszaállítás ugyanígy. Teszt: ha az audit elbukik, a kreatív-írás is visszagörgetődik (Codex).
  - A futás-azonosító külön kulcs az audit `after`-jében, nem a mezőértékek között. A visszaállítás csak a 3 mezőkulcsot hasonlítja, saját audit sort ír saját futás-azonosítóval, és a második futása 0 változás (CA).
  - Keyset lapozás id szerint; assert count = 3976; minden olvasás és írás `erste`-re szűrve.
  - **Megállási szabály adagonként** (CA): az adag leáll, ha bármely telekom sor változna, vagy ha a CAS-ütközés az adag 1%-a fölött van. Nem „kihagy és megy tovább”. Az ütközés-lista a Robinak küldött mintába kerül.
  - Sorrend: a ma írt 849 főcím → `headline`, ellenőrzés; csak utána a `visual_keyword`/`copy_keyword` adagonként. A 99 olvasatlan tő előbb olvasás.
  - Minden adag előtt száraz futás és minta (⚑ külön); élő írás Robi szavára.
- [ ] **5. Snapshot-overlay** a share-eken, Robi szavára a minta után.
  - Egy tranzakció; `SELECT … FOR UPDATE` client_id-re szűrve.
  - CAS: `md5(metadata)` Postgresben számolva a tárolt szövegen (a mező `text`), nem JS-ben újra-stringify-olva (CA).
  - Audit ugyanabban a tranzakcióban, a teljes before-ral.
  - Assert: a before és az after csak a 3 mezőben tér el. Csere nincs, a `generatedAt` marad.
  - Tesztek (Codex): snapshot-visszaállítás; közbeeső szerkesztésnél a visszaállítás kihagy; tenant-izoláció; a többi metadata érintetlen.

**A 4. szelet előkészítése: író, visszaállítás, overlay, tesztek (Robi, 2026-11-30: „Yes, start prep”; élő írás nincs)**
- **Touches:** a fenti 4. és 5. szelet „Előtte kész” pontjai és a „Visszaállítási eljárás”. Kód: két új lib-modul, két vékony CLI, két integrációs tesztfájl. Az `updateCreative`, a `writeAudit` és a share-oldal kódja nem változik. Szemantikai modell nincs.
- **Door:** kétirányú. Csak kód és a teszt-DB (`env -u DATABASE_URL`). A CLI-ket élő DB-n nem futtatom.
- **Seam:**
  - `applyCreativeFields(clientId, changes, { runId, dry })`;
  - `restoreCreativeFieldRun(clientId, runId, { restoreRunId, dry })`;
  - `overlayShareFields(clientId, shareId, { runId, dry })`;
  - `restoreShareOverlayRun(clientId, runId, { restoreRunId, dry })`.
- **Audit-forma:**
  - A `before` a teljes sor; az `after` a teljes új sor és mellette a `runId` (külön kulcs).
  - A kreatív PATCH ugyanezt a formát írja. A History fiók a legfrissebb bejegyzés `after.version`-jéből veszi a mentés verzióját, a „Restore” gombja a `pickWritable`-n át csak írható mezőt küld, így a `runId` nem zavar.
  - A share-overlay `before`-ja a teljes metadata-szöveg, az `after`-je a futás id-ja, az írt szöveg md5-je (Postgresben számolva) és a mezőlista.
- **Szabályok:**
  - Az író előbb az egész adagot ellenőrzi, és csak utána ír.
  - Leáll írás nélkül, ha:
    - egy id nem ennek a kliensnek a sora (így néz ki egy telekom-id);
    - archivált a sor;
    - egy id kétszer szerepel;
    - üres string érkezik (főcím híján `NULL` jár);
    - a `runId` már használt;
    - a verzió-ütközés az adag 1%-a fölött van.
  - Írás közben az 1% fölötti ütközés megállítja a maradékot.
  - Soronként egy tranzakció: before-olvasás, `updateCreative` (CAS), `writeAudit`.
  - A visszaállítás mezőnként dolgozik. Ha a mező most is a futás értéke, visszaírja a before-t. Ha már a before-on áll, nem nyúl hozzá. Minden más esetben ütközésként listázza, és nem nyúl hozzá. A saját auditja saját `runId`-t kap; a második futás 0 változás.
  - Az audit-olvasás keyset lapozással megy az `audit_log.id`-n (`db-reads.md`).
- **Prediction:** minden új teszt előbb piros (a modul hiánya), aztán zöld. A meglévő 1419 teszt változatlanul zöld. Ismeretlen: hogy a `LIKE` előszűrő elég gyors-e az élő `audit_log`-on; élőben a CLI kiírja a futás idejét.
- [x] P1 piros tesztek a kreatív-íróra és -visszaállításra:
  - írás, verzió +1, audit `runId`-vel, régi verzióra mentés elutasítva;
  - visszaállítás az eredetire, és a második futás 0;
  - közbeeső szerkesztés: a mező kimarad és listázódik, a többi mező visszaáll;
  - telekom-id az adagban: leállás írás nélkül; a telekom kliens futása nem látja az erste audit sorait;
  - 1% fölött leállás; az audit hibája a kreatív-írást is visszagörgeti;
  - a többi oszlop érintetlen;
  - üres string és újrahasznált `runId` elutasítva.
- [x] P2 `src/lib/creative-field-run.ts`, amíg zöld nem lesz. 14 teszt; előbb a modul hiánya miatt piros.
- [x] P3 piros tesztek a share-overlayre és -visszaállításra:
  - a 3 mező az élő sorból kerül be, a többi metadata (és a `generatedAt`) változatlan;
  - a visszaállítás bájtra az eredeti szöveget adja, és a második futás 0;
  - közbeeső változás: kihagyja;
  - tenant: más kliens share-je `not_found`;
  - az audit hibája visszagörgeti a share-t.
- [x] P4 `src/lib/share-field-overlay.ts`, amíg zöld nem lesz. 8 teszt. Eltérés a tervtől: más kliens share-je nem `not_found`, hanem leállítja az egész adagot (egy tranzakció), írás nélkül, ahogy a kreatív-író is.
- [x] P5 CLI-k:
  - `scripts/creative-fields.ts apply|restore`;
  - `scripts/share-field-overlay.ts apply|restore`;
  - alapból száraz futás, élesen csak `--live`.
  - Füstpróba a teszt-DB-n.
- [x] P6 `tsc`, lint, `npm test`; friss kontextusú Codex-review (implementáció + security) a négy függvényről és a két CLI-ről; review-szakasz; commit (push nélkül).
  - [x] Codex, 1. kör: **Stop** (`~/agent-bus/requests/20261130-2110-mm6-slice4-restore-review.md`, a válasz mellette `.codex.md`). Javítva:
    1. **Futás-id verseny.** Az id-ellenőrzés a tranzakción kívül volt: két egyszerre induló futás ugyanazzal az id-val írhatott, és a visszaállítás ezt már nem tudta szétválasztani.
       - Új `claimRun`: tranzakciós advisory lock az id-n (`pg_advisory_xact_lock(hashtext(…))`), alatta ellenőrzi és megírja a foglaló audit sort (`entityId = run:<id>`, `action = bulk_update`). A második foglalás megvárja az elsőt, megtalálja a sorát, és elutasítva.
       - A `runIdUsed` most pontosan ezt a sort keresi (`LIKE` nélkül), így a beágyazott `runId` kulcs sem téveszti meg (Codex 4. megjegyzése).
       - Kreatív-író és -visszaállítás: a foglalás az első írás előtt, külön commitolva. Egy félúton leálló futás megtartja az id-ját, az írt sorai visszaállíthatók.
       - Share-overlay és -visszaállítás: a foglalás az adag tranzakciójában van, így visszagörgetésnél az id is felszabadul.
    2. **A leállt adag 0-val lépett ki.** Most mindkét CLI 2-vel lép ki, ha az adag leállt, vagy a visszaállítás ütközést vagy hiányzó sort hagyott. Hiba esetén továbbra is 1.
    3. **Hiányzó tesztek**, most megvannak:
       - írás közben keletkező ütközés: 101 sor, a 0. sor után az 50. és a 60. szerkesztve. Leáll a 60.-nál, a 0–49 és 51–59 marad (auditálva), a 61–100 érintetlen, a visszaállítás mindet visszaadja;
       - lapozás 500 fölött (505 sor);
       - beágyazott `runId`;
       - determinisztikus párhuzamossági teszt az írónak, a kreatív-visszaállításnak és az overlaynek: a foglalás nyitott tranzakcióban tartva, `waitForLockWaiter`, elengedés, „already used”, írás nincs.
       - Az audit-hiba tesztek most csak a sor auditját buktatják, nem a foglalásét.
    - Mutációs próbák, mind piros, majd visszaállítva:
      - lapozás nélkül → az 505-ös teszt;
      - advisory lock nélkül → pontosan a két kreatív párhuzamossági teszt;
      - írás közbeni leállás nélkül → a közbeeső-ütközés teszt;
      - `LIKE`-os foglalás-keresés → a beágyazott-kulcs teszt;
      - overlay foglalás nélkül → a share párhuzamossági teszt.
    - 19 + 9 teszt zöld; `tsc` tiszta; lint az alapvonalon (0 hiba, 136 figyelmeztetés).
  - [x] Codex, 2. kör: **OK with changes** (`~/agent-bus/requests/20261130-2130-mm6-slice4-restore-review-r2.md`, a válasz mellette `.codex.md`). A futás-id verseny szerinte zárva: a `claimRun` mind a négy belépési pontot sorba állítja, a `hashtext`-ütközés csak várakozást okoz, duplikált id-t nem. Beépítve:
    1. **Párhuzamossági teszt a share-visszaállításra is**, így most mind a négy belépési pontnak van ilyen tesztje. Mutációval ellenőrizve: foglalás nélkül piros.
    2. **A kreatív-író megtartja a foglalást**, ha a sora elbukik: a teszt ezt is nézi (ugyanaz az id utána „already used”).
    3. **A CLI kilépési kódjai**, füstpróba a teszt-DB-n:
       - leállt adag → 2; sikeres írás → 0; újrahasznált id → 1;
       - kreatív-visszaállítás ütközéssel → 2 (másodszor is 2);
       - overlay → 0; share-visszaállítás ütközéssel → 2, ütközés nélkül → 0;
       - a teszt-DB utána kiürítve.
    4. **Előfeltételek a kódban leírva:**
       - a kreatív-foglalás csak tranzakción kívül hívva commitol azonnal;
       - a visszaállítás csak a lezárt vagy leállt futás után indulhat, mert a futás audit-sorait egyszer, az elején olvassa.
  - Végső állapot: 19 + 10 teszt zöld. A teljes csomag (az utolsó teszt-hozzáadás előtt): 151 fájl, 1447 teszt, mind zöld. `tsc` tiszta; lint az alapvonalon (0 hiba, 136 figyelmeztetés).
- [x] **Robi döntése (Codex 2. kör): mit mutasson a felület a futás nyomából.** Robi: „Hide it”.
  - **Kész:** a `runId` és a `restoreOf` bekerült a share-oldal történetének `IGNORED_FIELDS`-ébe (`src/app/share/[id]/history/route.ts`). Teszt: `share-history-route.test.ts`, előbb piros volt (a két kulcs mezőként listázva), most zöld.
  - **Javítás a kérdéshez képest.** A kérdésben „History fiók” állt, de az `EntityHistoryDrawer` kreatívnál meg sem nyílik: csak topics, audiences és messages entitással használják, és a kreatívoknak nincs history-route-juk. Ahol a `runId` tényleg látszott volna, az a nyilvános share-oldal története, amely a kreatív megváltozott mezőinek nevét listázza. Ezt rejtettem el. A fiók érintetlen, mert semmi, ami odaér, nem visz `runId`-t.
  - **Eredeti leírás (téves hellyel):** a futás audit sora a teljes sor mellett a `runId`-t is viszi. A fiók diffje (`EntityHistoryDrawer.tsx`, `HIDDEN_DIFF_KEYS`) minden kulcsot összevet, így az író sora mellett megjelenik egy „runId ∅ → s4-batch1” sor, a visszaállítás sora mellett a `runId` és a `restoreOf` is.
  - **Dashboard-aktivitás.** A foglaló sor egy `bulk_update` a `creatives` (vagy `share_galleries`) alatt, felhasználó nélkül, futásonként egy, akkor is, ha a futás semmit nem írt.
  - **Changelog fül.** A foglaló sor így jelenik meg: `bulk_update creatives/run:<id>`.
  - Javaslatom: maradjon így. A „runId” sor megmondja, melyik futás írta a mezőt; a foglaló sor futásonként egy. A másik lehetőség egy sor: a `runId` és a `restoreOf` bekerül a `HIDDEN_DIFF_KEYS`-be.

**Review — a 4. szelet előkészítése (2026-11-30)**
- **A jóslatból bejött:**
  - minden új teszt előbb piros volt, aztán zöld;
  - a meglévő tesztek zöldek maradtak (1441 → 1447, a különbség az új tesztek).
- **Nem láttam előre:** a futás-id versenyt.
  - Az „id használt?” ellenőrzés a tranzakción kívül volt, és a tervben sem szerepelt, hogy két futás ugyanazzal az id-val indulhat. Codex 1. köre fogta meg.
  - A mechanizmus-javítás a foglalás, egy helyen, a `claimRun`-ban: lock, ellenőrzés és írás egy egységben. Ez egyszerre zárta a beágyazott-kulcsos téves egyezést is.
- **Ismeretlen maradt:** milyen gyors a `LIKE` előszűrő az élő `audit_log`-on. Élőben a CLI kiírja a futásidőt.
- **Lecke-javaslat (Robi dönt):** egy „egyszer használható azonosító” ellenőrzése mindig ugyanabban a zárban történjen, mint a foglalás. Ide illik a `~/.agents/standards/db-reads.md` mellé egy sor („check-then-write egy id-re: advisory xact lock vagy unique index, és determinisztikus párhuzamossági teszt `waitForLockWaiter`-rel”).
- **Mellékes lelet, nem javítva:** a képolvasás és a manifest audit sorai részleges objektumot írnak `version` nélkül, ezért ezeknél az entitásoknál a History fiók Restore gombja nem működik.
- **Élő írás nem volt.** A 4. szelet adagjai és az 5. szelet overlay-e csak Robi szavára indulnak, a minta jóváhagyása után.
- [x] **`6.143.1`** (az előkészítés és a share-történet javítása). Robi szavára („Bump to 6.143.1, merge and push”, 2026-11-30): az ág fast-forwarddal ment a main-be, push.

**2026-11-30 — `6.143.1` deploy (Robi: „Deploy 6.143.1”)**
- **Touches:**
  - Egyetlen futásidejű változás: a share-oldal történet-route-ja (`src/app/share/[id]/history/route.ts`, `IGNORED_FIELDS` +`runId`, `restoreOf`). Ez csak olvas, `view_count` nincs.
  - A két új lib-modult csak a scriptek és a tesztek importálják.
  - A lockfile, a `templates/`, a `deploy/`, a `db/`, a `next.config` és az API változatlan, így nincs `npm ci` és nincs migráció.
  - Szemantikai modell nincs; a REBUILD_SPEC (2026-09-06-i fájl) a share-történetet nem írja le.
- **Door:** kétirányú (`git revert e5fcc19`, push, deploy). A blast radius mindkét tenant teljes újraindítása, és a build a custombrainnel közös doboz erőforrását használja.
- **A scriptek ott lesznek a dobozon, de futtatni nem szabad őket** (CA): a 4. szelet élő futása egyirányú ajtó, saját review-kérés, száraz futás, mentési pont és Robi szava kell hozzá.
- [x] Review: `~/agent-bus/requests/20261130-2257-mm6-6.143.1-deploy.md`. **CA: OK**, **Codex: OK with changes**; beépítve:
  - a commit-ellenőrzés blokkoló: kézi `git pull --ff-only`, és a HEAD = `45f7656` a `mm6-deploy` előtt;
  - a D5 csak akkor indul, ha minden D4-kapu átment;
  - a custombrain állapota előtte és utána;
  - az erste sikeres history-válaszában nincs `runId` / `restoreOf`;
  - a telekom share-200 kapu kihagyva, mint az A és a B deploynál.
- [x] D1 pre-flight (csak olvasva, Box B, ~21:55 UTC):
  - mindkét HEAD `bd529be` (6.143.0, visszaállítási pont);
  - 0 tracked módosítás, `templates/` tiszta, nincs `.next-old` / `.next-build`;
  - a stamp = a lockfile (`7138f573…`);
  - a `mm6-deploy` / `mm6-maint` azonos a repóéval;
  - pm2 restartok 9 / 9, az error.log 0 / 0 sor;
  - Node v24.22.3, Next 16.4.5;
  - / 61%, 2383 MB elérhető;
  - az `ls-remote` main `45f7656`.
- [x] D4 telekom, 22:00–22:01 UTC. `mm6-deploy` rc 0, 57 s, a karbantartó oldal mögött 1 s, nincs `npm ci`, a legkisebb szabad memória 787 MB, kill nem kellett. Kapu, mind átment:
  - HEAD `45f7656`, 6.143.1;
  - pm2 online, restart 9 → 10;
  - `/login` 200 (helyi és publikus), `/_next/image` 404;
  - az error.log 0 sor, nincs maradék, 0 tracked;
  - history 404 egy nem létező share-re;
  - history 200 a `3_Ml4cJyfDkA` / `creative:17831`-re (1 szekció), `runId` / `restoreOf` nélkül;
  - a custombrain online, restart 0, HTTP 200 (előtte is).
  - Napló: `d1431-telekom-20261130-220012.log` (+ `.mem`), az infra-map rollback-mappájában.
- [x] D5 erste, 22:01–22:02 UTC, előtte 1983 MB szabad. `mm6-deploy` rc 0, 40 s, a karbantartó oldal mögött 1 s, nincs `npm ci`, a legkisebb szabad memória 1280 MB. Kapu, mind átment:
  - ugyanaz, mint a D4-nél (restart 9 → 10), és a `templates/` nem tér el a `bd529be`-től;
  - az archivált `cf_cU6mgoWil` 200, a `view_count` előtte és utána 7;
  - history 200 a `07nTfYNZSuJb` / `creative:15917`-re (2 szekció: a kreatív és a kártya), `runId` / `restoreOf` nélkül;
  - a telekom `/login` továbbra is 200; mindkét error.log 0 sor; a custombrain változatlan.
  - Napló: `d1431-erste-20261130-220135.log` (+ `.mem`), ugyanott.
- Az élő appban nem kattintottam: a share-oldal történet-paneljét a route-válasz és a teszt fedi. A 4. szelet scriptjei ott vannak mindkét checkoutban, de nem futottak.

**Döntések (Robi, 2026-11-30):**
- **D1** — saját Headline mező (`creatives.headline`), a Content fülön szerkeszthető.
- **D2** — a Released version a fájlnévből jön, csak olvasható.
- **D3** — mind a 3100 fájlnév-szelet visual keyword felülírható (a `07nTfYNZSuJb`/`WYs4WUUYouoY` 195 sora is).
- **D4** — a 752 tövet én csinálom, szakaszosan; az első adag után mintalista Robinak.
- **D5** — a kulcsszó egy kifejezés („kosárlabdás zsákol”, „15M Ft nagyobb terveidhez”), nem 3–6 kisbetűs kulcsszó; a manifest is így (Robi: „a manifest md-t javítsuk a fentiek szerint”). Ez a 2026-11-23-i „3–6 kulcsszó” döntést váltja.

- [x] Tervezési review, 1. kör: `~/agent-bus/requests/20261130-1350-mm6-creative-headline-keywords.md`.
  - **Chief Architect: OK with changes.** Beépítve:
    1. A `0020` migráció a `0019`-re épül, main-ből generálva.
    2. **Mechanizmus-javítás a Released versionre.** Egy helper, `releasedVersion(creative)` a fájlnév `_nN`-jéből. Ezt használja a dialógus ÉS a két export (`gen-mc-export.ts:451`, `patch-mc-export.ts:66`); ma mindkét export üres értéket ír a 862 sorra. Piros teszt: `_n4` a fájlnévben, `banner_version` NULL. A 4 `02`/`2` sornál a fájlnév nyer.
    3. **Második testvér-hiba.** Az `import-xlsx.ts:439` a „Visual_description” oszlopot a `copy_keyword`-be írja. Az új jelentés (kulcskifejezés) mellett ez szennyezné a mezőt, ezért a 3. szeletben ez a megfeleltetés kikerül.
    4. **Kifelé egyirányú ajtó.** A kliens-exportokban a `visual_keyword` oszlop jelentése megváltozik (fájlnév-szelet → képi kulcsszó). Ezt a következő export előtt Robinak jelezni kell. Az írás az entity útján megy (`updateCreative` + audit a before-értékkel); egy száraz soron ellenőrizve.
    5. **Sorrend a 4. szeletben.** Előbb a ma írt 849 főcím átmásolása a `headline`-ba és ellenőrzése, csak utána a `visual_keyword` átírása.
    6. **Olvasás és szűrés.** Keyset lapozás id szerint, a száraz futás előtt assert: count = 3976. Minden olvasás és írás `erste` tenantra szűrve; ellenőrzés, hogy telekom-sor 0 változik.
    7. A 120 eltérő leírású tő külön listán megy a mintában (⚑).
    8. **Snapshot-overlay.** Előtte a before-snapshot mentése, csak a 3 mező változik, és csak Robi szavára a minta után.
    9. Az 1. és 2. szelet (kétirányú) mehet előbb.
  - **Codex: Stop** az adat-szeletre; a UI és a séma iránya rendben. Beépítve fent: egyirányú ajtó és visszaút (oszlop marad), visszaállítási eljárás, kreatívonkénti főcím és `NULL`, a két verziót nem emelő író, az overlay CAS-a és zárja, a teszt-lista, az azonos-token szabály, a szelet-sorrend (Headline szekció a 3.-ban, bump minden deploy előtt).
- [x] Tervezési review, 2. kör: `~/agent-bus/requests/20261130-1440-mm6-creative-headline-keywords-v2.md`. **Chief Architect: OK with changes**, **Codex: OK with changes**; Stop nincs. Mindkettő szerint az 1. és 2. szelet indulhat (adathoz nem nyúl). A változások fent, a szeletekben.
- [x] Mintalista az 1. adagról (101 tő, 443 kreatív, 7 ⚑, 19 olvasatlan tő külön): **Robi jóváhagyta** („Jóváhagyom így”, 2026-12-01).
  - A 7 ⚑ az élő DB-ből megnézve (csak olvasás). Az MC289_d n3/n4 és az MC47_a ugyanaz a kép más vágásban: a tő kulcsszava marad.
  - Az MC33 a–d tövein két kép van: 5 méreten személyes fotó, egy további 1080x1080-on tárgyfotó. A mintában az a/b/d kulcsszava a tárgyé volt, vagyis 6-ból 1 kreatívra igaz. **Döntés (Robi):** itt a visual keyword kreatívonként megy (fotó: apa nevető kisbabával / felnőtt és baba összekulcsolt keze / csecsemő és apa feje egymás mellett / mosolygó csecsemő pólyában; tárgy: cumisüveg / mózeskosár / etetőszék / rácsos kiságy).
  - A headline betű szerint a képről jön, az elírásaival együtt („lehetőségeidből”, „m😊soly”); a copy keywordben javítva.
  - A 19 olvasatlan tő nincs az 1. adagban: előbb olvasás.

**2026-12-01 — a 4. szelet első élő futásai: A (`s4-headlines`) és B (`s4-batch1`)**
- **Touches:** 1249 aktív erste kreatív `headline`, `visual_keyword` és `copy_keyword` mezője, a `creative-fields.ts apply` útján. Share-snapshot és telekom nem.
- **Door:** egyirányú (élő adat). Visszaút: `restore --run <id> --as <id>-undo` (előbb B, aztán A), végső esetben a tábla-dump.
- **A — a tegnapi 849 főcím a `headline`-ba** (a CA sorrendje). 846 sor; 3 kimarad, mert a főcím nincs a kreatív saját olvasásában:
  - 18423 és 17702 (MC146 image-only): a képen nincs szöveg;
  - 17775 (MC332b n2 1080x1080): a képen „a céljaid” áll, tegnap „az álmaid” ment rá. Ez a terv saját ellenőrző példája.
- **B — az 1. adag:** 443 kreatívból 422 sor.
  - 21 kreatív kimarad, mert olvasatlan (se szöveg, se leírás): az MC27_a öt mérete, a 300x250-esek egy része és az MC41 egy 480x480-asa. Az olvasási listára kerülnek.
  - **32 kreatív szövege eltér a tőétől:**
    - az MC33 a–d fotóméretein „Kalkulálj velünk!” áll;
    - az MC289_d n3/n4 fotóméretein „Kamatmentes Munkáshitel az Erstétől! Igényeld most!” áll.
    - A fájl a saját olvasásukból adja a headline-t, és a mintában ugyanehhez a főcímhez tartozó copy keywordöt. **Ehhez Robi külön igenje kell.**
- [x] Száraz futás az élő DB-n (~08:20 UTC): A 846/846, B 422/422; 0 ütközés, exit 0. Utána 0 foglaló sor, 0 audit sor, minden `headline` és `copy_keyword` NULL.
- [x] Review: `~/agent-bus/requests/20261201-0927-mm6-slice4-run1.md`. **CA: OK with changes**, **Codex: OK with changes**; Stop nincs. A változások lent, és a kérés „r1” részében.
  - Hatókör-pontosítás (Codex): a `version` és az `updated_at` is változik. A share-oldalak nyilvános history-panelje az élő auditot olvassa, ezért ezek az írások ott az 5. szelet előtt is látszanak (mezőnevekként; a `runId`-t és a `restoreOf`-ot a 6.143.1 óta elrejti).
  - Spec: REBUILD_SPEC §3.5 (`creatives`, fájl 2026-11-27) csak az oszlopokat sorolja (`copy_keyword`; a `visual_keyword` az assets-alakból, „Filter taxonomy”). A `headline` oszlopot és a kulcsszavak jelentését nem írja le; az adatszabályok a 2026-11-30-i tervből jönnek (fent).
- [x] Folytatási teszt (CA): ha egy futás megszakad, az élő állapotból új azonosítóval (`<id>-r2`) folytatható; a már megírt sorok „unchanged”-ként jönnek, nem ütközésként, és a két restore (újabb előbb) mindent visszaad. `tests/integration/creative-field-run.test.ts`, kódváltozás nélkül zöld (20/20).
- [x] Bemenetek rögzítve: Drive `MessagingMatrix/mm6-docs/slice4-runs-2026-12-01/`, `SHA256SUMS`-szal (`cat` + `cmp`). Benne a generátor (`build.py`), a két dump, a futásfájlok, a `rebase.py`, a `gate.ts`, a száraz futások kimenete és a telekom-alapállapot (`baseline-pre.json`).
  - B két változatban: `s4-batch1.own.json` (a 32 a saját olvasásából kap headline-t) és `s4-batch1.kwonly.json` (a 32 csak `visual_keyword`-öt kap). Ha Robi a B élesítéséig nem mond igent a 32-re, a kwonly megy (CA), a másik 390 nem vár.
  - `rebase.py`: B az A után pontosan a 19 közös soron egy verzióval feljebb jár, másban nem változik. Bármi más eltérés: megállás, Robit kérdezni.
  - `gate.ts` (csak SELECT): 1 foglaló sor; a futás audit sorai pontosan a fájl id-jai, mindegyik egyszer; minden sor élő mezői = a fájl `set`-je, verzió = listázott + 1; az audit before/after között csak a `set` mezői, a `version` és az `updatedAt` változott; az erste headline-összeg = várt; az aktív erste szám és a telekom (darab, `max(updated_at)`, `s4-` audit sorok) = alapállapot. A teszt-DB-n kipróbálva: írás után PASS, öt elrontott esetben FAIL.
  - Friss száraz futás az élő DB-n: A 846/846, B own 422/422, B kwonly 422/422; 0 ütközés. Utána 0 foglaló és 0 `s4-` audit sor. Alapállapot: erste 3976 aktív, 0 headline; telekom 3 kreatív.
- [x] Robi: a 32 kreatív headline-ja a saját olvasásukból megy („Igen, a sajátjából”, 2026-12-01). B tehát az `s4-batch1.own.json`-ból épül, a kapu 1235 headline-t vár.
- [x] Robi: „Go” (2026-12-01).
- [x] Mentési pont (CA): `df` előbb; `pg_dump -Fc -t public.creatives -t public.audit_log` egy fájlba a Box B kötetén, új mappában (az infra-map szerinti helyen); méret és SHA256 feljegyezve; `pg_restore --list` olvashatóság-próba. Plusz helyben a 1249 sor JSON-exportja. Teljes táblás visszaállítás külön döntés.
  - **Kész, 09:22 UTC:** a kötet 10%-on (85 G szabad). A dump 3 035 303 bájt, sha256 `cdef4ca2…`; a `pg_restore --list` mindkét táblát és az adatukat is olvassa. A mentés pillanatában 4036 kreatív és 30 988 audit sor volt (max id 30988). A mappa az infra-map Box B sorában. Helyben: `pre-runs-1249.json` (1249 teljes sor, a futások előtti állapot) a Drive-mappában.
- [x] A élesben, a Macről a tunnelen: `caffeinate -i`, a tunnelen `ServerAliveInterval`. Kapu: exit 0, written 846, unchanged 0, ütközés 0 (az exit 0 egymagában ütközést is enged); `gate.ts check s4-headlines s4-headlines.json baseline-pre.json 846` PASS; restore száraz futás (`--client erste --as s4-headlines-undo`): 846, 0 ütközés, 0 hiányzó.
  - **Kész, 09:22:48–09:25:39 UTC (170 s):** written 846 of 846, unchanged 0, ütközés 0, exit 0. Gate PASS (846 audit sor + 1 foglaló; 846 headline; telekom változatlan). A 846 soron `headline` = `visual_keyword`. A restore száraz futása: 846, 0 ütközés, 0 hiányzó.
- [x] B: `rebase.py` → `*.afterA.json` (19 verzió +1, más nem), száraz futás (422/422, 0 ütközés), élesben. Kapu: exit 0, written 422, ütközés 0; `gate.ts check s4-batch1 <afterA fájl> baseline-pre.json 1235` (own) vagy `1203` (kwonly) PASS; restore száraz futás tiszta.
  - **Kész, 09:27:08–09:28:33 UTC (84 s), az own változat:** a rebase kimenete bájtra egyezik a rögzített `s4-batch1.own.afterA.json`-nal; a száraz futás 422/422, 0 ütközés. Élesben written 422 of 422, unchanged 0, ütközés 0, exit 0. Gate PASS (422 audit sor + 1 foglaló; 1235 headline, 408 copy keyword = 422 − 14 NULL; erste 3976 aktív; telekom változatlan). A restore száraz futása: 422, 0 ütközés, 0 hiányzó.
  - Az A kapuja B után pontosan a 19 közös soron bukik, a verzión (5, a fájl szerint 4). Ezeket a sorokat a B emelte; minden más A-ellenőrzés tart.
  - A futások kimenete, a kapuk és a hash-ek a Drive `slice4-runs-2026-12-01/` mappájában.
  - **Megszakadás esetén:** az író álljon le, mielőtt bármi restore indul. Az auditból kiolvasni, mely sorok mentek át; vakon újraindítani tilos. Folytatás új azonosítóval (`<id>-r2`), az élő állapotból felépített fájllal: a megírt sorok „unchanged”. Visszaút mindkét azonosítóra, az újabb előbb.
  - **A két futás között ne készüljön MC-export.** B után is 830 erste sor `visual_keyword`-jében a tegnapi főcím áll (849 − a B-ben átírt 19), vagyis az oszlop vegyes, amíg a többi adag le nem fut. Ha mégis kell export, Robinak szólni.
- [x] Rögzítés: todo, az infra-map Box B sora (futás-azonosítók, darabszámok, a mentés helye).
- [ ] Robi megnéz a dialógusban (csak olvasás) egy MC33 és egy MC289_d kreatívot: 16817 (MC33_a n1 1080x1080: „Kalkulálj velünk!” / apa nevető kisbabával / kalkulálj velünk) és 17210 (MC289_d n3 1080x1080: „Kamatmentes Munkáshitel az Erstétől! Igényeld most!” / nő gépsor mellett / kamatmentes Munkáshitel).
- Visszaút, ha kell: `restore --client erste --run s4-batch1 --as s4-batch1-undo --live`, utána ugyanez `s4-headlines`-re. Végső esetben a dump.
- Következik: a 21 olvasatlan kreatív és a 19 olvasatlan tő olvasása, a többi adag (830 sor `visual_keyword`-jében még a tegnapi főcím áll), majd az 5. szelet (share overlay), külön review-val.
- A 21 olvasatlan kreatív teljesen kimarad (kulcsszó sem; CA és Codex egyetért); a 19 olvasatlan tővel együtt az olvasási listán.

**2026-12-30: a 4. szelet 2. adagja (`s4-batch2`) élesben lefutott.** Robi az átnézett listára: „add the headlines”. Ütközés nem volt, a kapu PASS, a visszaállítás száraz futása tiszta. Visszaút: `restore --client erste --run s4-batch2 --as s4-batch2-undo --live`. A lista, a futásfájl, a futás előtti állapot és a kimenetek a Drive `mm6-docs/slice4-runs-2026-12-30/` mappájában vannak (a repó nyilvános). Következik: a többi adag, majd az 5. szelet.
