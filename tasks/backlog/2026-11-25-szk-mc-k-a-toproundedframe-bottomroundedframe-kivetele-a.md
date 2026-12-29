## 2026-11-25 — SZK MC-k: a `topRoundedFrame`/`bottomRoundedFrame` kivétele a `template_variant_classes`-ből (TERV, Robi go-jára vár)

*Behozva a mainbe 2026-12-15, a `great-jang-e48b68` worktree `63a423d` commitjából (Robi: „igen”). A tervező session (`local_cc05f372`) archiválva van. A terv továbbra is Robi go-jára és a Q1–Q4-re vár; a felmérés a 2026-11-25-i élő állapotot mutatja.*

Robi (2026-11-25, szó szerint): „minden SZK kreatívban majd ki kell venni a topRoundedframe és bottom Rounded frame osztályokat (úgy hogy a többi megmaradjon) mert 2026 06 óta a roundedFrame deprecated a template-ekben”.

### Felmérés (2026-11-25 17:18 UTC, csak olvasva, `default_transaction_read_only=on`)
- **Az egész DB-ben 78 sor** tartalmazza a két token valamelyikét, mind az Erste-ben (clientId 8): 48 `bottomRoundedFrame`, 30 `topRoundedFrame`. Más írásmód nincs (`topRoundedframe` stb. 0). Mind INACTIVE, placed, nem archivált. Egyik draft vagy archivált sor sem tartalmazza.
- **SZK: 48 sor, 2 kártyacsalád, mind a DCO tengelyen:** 321a és 321c, egyenként 24 audience-példány (`SZK_*` audience-ek, product SZK), topic `SZK_brand_NA_NA_TCU` (product SZK). **Az „SZK kreatív” két lehetséges jelentése (topic-előtag `SZK_`, illetve a product) ugyanerre a 48 sorra esik**, ezért ezt nem kell eldönteni.
- **A testvérek nem térnek el:** egy családon belül mind a 24 példány stringje azonos, és a családnak (szám, variáns, tengely) nincs olyan tagja, amelyből hiányozna a token.
  - 321a: `fullSurfaceColor stickerImage bottomRoundedFrame` → `fullSurfaceColor stickerImage`
  - 321c: `fullSurfaceColor teal objectGfx bottomRoundedFrame` → `fullSurfaceColor teal objectGfx`
- **SZA, nem SZK:** 30 sor `topRoundedFrame`-mel, 7 családban: 25a/b/c, 26a/b/c (egy-egy példány), 314c (24 példány). Ez nincs benne a kérésben (Q1).
- **⚠ A 321a és a 321c `customCss`-e maga is a frame-osztályra épít** (a 48 sorból mind a 48-ban; másutt sehol):
  - 321a: `.size-300x600 .bottomRoundedFrame main #stickerContainer {left:25px; top:340px; transform:scale(0.65);}`
  - 321c: `.size-300x600 .bottomRoundedFrame main #stickerContainer {left:-80px; top:230px}` és `.size-640x360 .bottomRoundedFrame main #stickerContainer {left:380px; top:130px}`
  - A token kivétele után ezek a szabályok nem illeszkednek, és a sticker a 300x600-ban (mindkettő) és a 640x360-ban (321c) visszaugrik az alap helyére (Q2).
- **Feed:** a 321 egyik élő SZK-feedben sincs benne: AdForm v1 (id 63, feltöltve 2026-09-30) és DV360 v1 (id 62). A régi AdForm v0-ban (id 56) benne volt. Az írás tehát egyik élő feedet sem változtatja meg. A 321 egy következő exportba csak akkor kerül be, ha kiválasztják, és akkor már frame nélkül.
- A teljes előző állapot (mind a 78 sor: id, PMMID, version, classes, customCss) itt van: `rounded-frame-rollback-2026-11-25.json`, a session-csoport jegyzetmappájában (`side-session-notes/local_a02d3415-…`). A rollback-lista lent áll.

**Touches:** a `messages.template_variant_classes` mező (REBUILD_SPEC §5 sématábla: „space-separated CSS classes”; Drive, 2026-11-25), Q2-től függően a `custom_css` mező is. A kártyamező variáns-szintű (`CARD_FIELDS`, `src/lib/entities/messages.ts:983`). Szomszédok:
- a `templates/html` CSS-e (`main.css:184-190`, `640x360.css:28-29`, `300x600.css:64`, `970x250.css:85, 168-178`);
- a preview PNG-k;
- a feed-export carry-forward (`feed-export.ts:420`).

Kódváltozás nincs. Szemantikai modell nincs, ami lefedné.
**Door:** egyirányú, élő adat (`git revert` nem vonja vissza). Blast radius: 48 sor, 2 kártya. Mind INACTIVE, és egyik élő feedben sincs benne, tehát kiszolgálásban semmi nem változik. Visszaállítás: a rollback-lista szerint, soronkénti `mc_update`-tel, vagy a UI History-jából, mert soronként van audit.
**Jóslat:**
- A 48 sorban a string a fenti új értékre változik, a többi token és a sorrendjük marad.
- `version` +1, `updated_at` új, soronként egy `update` audit before/after-ral.
- Ami nem változik: PMMID, UTM, minden más oszlop, a 30 SZA-sor (ha Q1 = nem), a többi kliens, az élő feedek.
- **Mellékhatás, mérve:** az `updateMessage` minden írásnál újraszámolja az UTM-oszlopokat és a `final_trafficked_url`-t a mai patternek szerint (`messages.ts`, `updateMessage`). A PMMID-et megtartja. Csak olvasó dry run 2026-11-25-én (`traffickingColumns` a mai patternekkel, a 78 soron):
  - **a 48 SZK-soron 0 eltérés**, tehát az írás itt semmi mást nem változtat;
  - az SZA-ból 6 soron (25a/b/c, 26a/b/c) a `final_trafficked_url` végére egy `&` kerülne. Ez a patternek azóta bekövetkezett változásából jön, és csak Q1 = igen esetén számít.
- Renderben eltűnik a fehér keretvonal, és vele a template frame-függő térközei is. A szöveg és a CTA-kártya lejjebb kerül: `padding-bottom` 2–2,2rem, `#cardContainer bottom:2rem`, a 300x600 `fullSurfaceColor` sticker `top:-2.5rem`, a 970x250 sticker `right:2rem`.
- Q2 = (a) esetén a sticker a fent felsorolt méretekben a template alap helyére ugrik.
- A meglévő preview PNG-k (2026-09-24) addig mutatják a keretet, amíg nincs `preview_generate`.
- **Ellenőrzés:**
  - SQL: 0 sor tokennel a 48 id-n; minden más oszlop egyezik a dumppal; a string pontosan az elvárt; `version` = régi+1.
  - Utána `preview_generate` a 321a-ra és a 321c-re, és a 4 méret szemmel.
- **Ismeretlen:** egyezik-e a box `templates/html`-je a repóéval. A render a box példányát használja. Ez a látványt érinti, az adatot nem.

**Seam:** az MCP `mc_update`, a meglévő írási út: optimistic lock, audit. Mellette a csak olvasó SQL-ellenőrzés a dump ellen. Új kód és új teszt nincs.

**Írás módja (ajánlás):**
- Soronként `mc_update`, 48 hívás. A limit 60/perc, és ez belefér.
- Közvetlenül előtte `mc_get` számra és variánsra: ez adja minden példány friss `version`-jét és stringjét.
- Az új érték minden soron az adott sor saját stringjéből készül: a két tokent kiveszi belőle, és soha nem egy kész stringet ír rá. Ugyanaz a kivétel megy mind a 24 testvérre, Local hatókörrel, propagálás nélkül.
- Ha valahol `version_conflict` jön, megállok, és újraolvasok.
- Az `mc_update_batch` atomi lenne, de az auditja csak az id-kat tárolja before-érték nélkül. Ezért a soronkénti hívást ajánlom.

### Rollback-lista (id → régi érték, 2026-11-25 17:18 UTC)
- **321a**, régi `template_variant_classes` = `fullSurfaceColor stickerImage bottomRoundedFrame`. 24 id: 34801, 35523, 35524, 35525, 35526, 35527, 35528, 35529, 35530, 35531, 35532, 35533, 35534, 35535, 35536, 35537, 35538, 35539, 35540, 35541, 35542, 35543, 35544, 35545. Régi `version`: 34801 = 178, a többi 4.
- **321c**, régi `template_variant_classes` = `fullSurfaceColor teal objectGfx bottomRoundedFrame`. 24 id: 34802, 35546, 35547, 35548, 35549, 35550, 35551, 35552, 35553, 35554, 35555, 35556, 35557, 35558, 35559, 35560, 35561, 35562, 35563, 35564, 35565, 35566, 35567, 35568. Régi `version`: 34802 = 249, a többi 6.
- A régi `custom_css` családonként azonos, és a dumpban szó szerint megvan. Ha Q2 = (b), a visszaállítás: a `.bottomRoundedFrame ` minősítő visszaírása a fenti 3 szelektorba.

### Robi döntései (ajánlással)
- [ ] **Q1 — csak SZK (48), vagy az SZA 30 sora is?** Ajánlás: **most csak SZK**, ahogy kérted. Az SZA-ra külön go. Ellene szól: amíg az SZA-sorok használják a `topRoundedFrame`-et, a CSS-szabályt nem lehet kivenni (Q4). Az SZA-sorok `customCss`-e nem hivatkozik a frame-re, így ott csak a token jönne ki.
- [ ] **Q2 — a `customCss` frame-függő sticker-szabályai.** (a) Csak a token jön ki. A sticker a 300x600-ban és a 321c 640x360-ában az alap helyére ugrik. (b) **Ajánlás:** a token mellett ugyanabban a hívásban a 3 szelektorból kikerül a `.bottomRoundedFrame ` minősítő, a szabály többi része marad. Így a kézzel hangolt sticker-pozíció tovább él. Ez is kivétel a meglévő stringből, soronként. Mindkét esetben `preview_generate`, utána szemrevételezés.
- [ ] **Q3 — írás módja:** soronkénti `mc_update` (ajánlás, fent), vagy egy `mc_update_batch`.
- [ ] **Q4 — `template.json` és CSS.** Ajánlás:
  - a két tokent most vedd ki a `template.json` `options`-ből. A chip eltűnik, és a draft-validáció (`drafts.ts:168`) elutasítja, így új használat nem jön. A meglévő sorokat ez nem érinti.
  - **a CSS-szabályok maradjanak**, amíg egyetlen sor sem használja a tokeneket (az SZA 30 sora még igen). Utána külön szelet: előbb a box `templates/html` diffje a repóval, mert a boxon volt már közvetlen szerkesztés, csak aztán a törlés.
  - A `template.json` módosítása deployt kíván.
  - Az AdForm DCO-template-et (Drive, „AdForm FINAL 2026”) egyik lépés sem érinti.

### Szeletek
- [ ] **S1** (Robi go-ja, Q1–Q3 után) Írás: `mc_get` (321a, 321c) → soronként `mc_update` a fenti szabállyal → SQL-ellenőrzés a dump ellen. Q1 = igen esetén ugyanez az SZA 30 sorára, külön lépésben.
- [ ] **S2** (S1 után) `preview_generate` a 321a-ra és a 321c-re (és az SZA-ra, ha volt), majd a 4 méret szemrevételezése. Ha rossz, rollback a lista szerint.
- [ ] **S3** (Q4 után, külön, kódváltozás + deploy) `template.json` opciók; később a CSS-szabályok, box-diff után.
- [ ] **S4** Review-szakasz ide, eredményekkel.

**Mechanizmus-javaslat (külön szelet, Robi dönt):**
- **A mechanizmus:** az MCP csak teljes stringként írja a `template_variant_classes`-t, így minden tömeges író kiolvas–módosít–visszaír, és egy elrontott érték letörli a layout-osztályokat.
- **Testvér:** az AI-label kiosztása (`aiLabelWhite`/`aiLabelBlack`, az ai-label-survey S2-je) ugyanebbe fut bele.
- **Javítás:** az `mc_update`/`mc_update_batch` fogadjon `templateVariantClassesAdd`/`templateVariantClassesRemove` token-listát, amit a szerver az aktuális értékre alkalmaz. Teszt: a meglévő tokenek és a sorrend megmarad, ismétlés nincs.
- Ez a mostani adatjavításnál nem kell, mert 2 család és 48 sor van: előbb a javítás, a mechanizmus a következő szelet.

**Mellékes lelet (nem ehhez a változáshoz):** a REBUILD_SPEC Global edit bekezdése szerint a `startDate`/`endDate` nem propagál. A kód szerint igen: 2026-08-17 óta a státusz és a dátumok is variáns-szintűek (`messages.ts:972`). A spec itt elavult.
