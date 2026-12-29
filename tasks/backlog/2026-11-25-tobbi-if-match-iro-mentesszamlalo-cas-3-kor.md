## 2026-11-25 — Többi If-Match-író: mentésszámláló-CAS, 3. kör (KÉSZ, 6.135.2, a main-be merge-ölve Robi go-jára; push és deploy Robi go-jára vár)

Az ág a main-re (`27a935d`, benne a 6.135.1 `523bb2c` merge-e és deployja) van rebase-elve, így a 2. kör (`holdRowLock(id, table)`) már benne van. Előzmény: 1. kör `messages` (6.135.0), 2. kör topic/audience (6.135.1), mindkettő a main-en. Ez a 2. kör review-jának „Ugyanez a mechanizmus más entitásokban” tétele.

**Mechanizmus (egy mondat):** az író zár nélkül olvasott soron nézi az If-Match-et (és a saját őrfeltételeit), aztán csak `id`-re ír, így ami közben commitolt, azt felülírja, vagy olyan döntés alapján ír, ami már nem igaz.

**Megfigyelve (kódolvasás, 2026-11-25), íróként:**

Javítandó, mert a kár megnevezhető:
- **W1 `updateAsset`** (`assets.ts:64`). Elvesztett mentés: két mentés ugyanarra a mezőre ugyanazzal az If-Match-csel (a `MediaEntityDialog` csak a változást küldi), mindkettő 200, a későbbi csendben felülír; az első felhasználó „saved”-et lát, az értéke eltűnt.
- **W2 `updateCreative`** (`creatives.ts:236`). (a) Ugyanaz az elvesztett mentés (UI + MCP `creative_update`). (b) **`promoteCreative`** (`promote.ts:194-226`): két egyidejű promote ugyanarra a kreatívra mindkettő MC-t hoz létre, és mindkettő átírja a kreatív `mc_number`/`mc_variant`-ját. A kreatív a második MC-re mutat, az első egy ACTIVE MC kreatív nélkül. A kódban már van „changed concurrently during promotion — retry” ág, de ma csak akkor sül el, ha a változás az `updateCreative` saját olvasása előtt landolt.
- **W3 `updateTextFormatting`** (`text-formatting.ts:81`). Elvesztett mentés a szabály szövegén (a DimensionGrid autosave csak a változást küldi); a `textFormatted` a scope-ba eső MC-k szövegére fut.
- **W4 `promoteDraft`** (`messages.ts:639`). A DRAFT-őr, a (nem kötelező) If-Match és az identitás (`landingUrl`, `versionNo`) zár nélküli olvasásból jön, az UPDATE csak `id`-re. (a) Ha közben a draft `landing_url`-je változik, a promote a régi LP-vel írja a `final_trafficked_url`-t, miközben a `landing_url` oszlop már az újat mutatja: a kimenő trafficking-URL rossz oldalra visz. (b) Két promote ugyanarra a draftra (két fül, vagy dialógus + MCP `draft_promote`) mindkettő átmegy a DRAFT-őrön, mindkettő 200; a második átírja a cellát, a variánst és a PMMID-et, az első válasza és audit-sora olyan cellát nevez, ahol a kártya már nincs.
- **W5 `deleteDraft`** (`messages.ts:820`), **visszafordíthatatlan**. A „nem draft” őr zár nélküli olvasáson fut, a DELETE csak `id`-re. Ha közben valaki promote-olja, egy friss, PMMID-es kártya végleg törlődik; ha szerkeszti, a szerkesztés a sorral együtt elvész, és az audit `before`-ja is a régi sort őrzi.
- **W6 `deleteMessages`** (`messages.ts:1905`, bulk delete), **visszafordíthatatlan**. A mérés-zár őr (`isMeasurementLocked(status)`) zár nélküli olvasáson fut. Ha közben a kártya ACTIVE lesz, vagy mozgatják (új PMMID), a DELETE egy mért kártyát töröl, aminek a PMMID-je riport-joinokat horgonyoz: épp azt, amit az őr megtiltana.
- **W7 `archiveMessage`** (`messages.ts:1360`). Visszafordítható, de két hívója az olvasott soron dönt: az MCP **`draft_archive`** (`mcp.ts:3480-3500`, draft-scope-os token is hívhatja, `status === "DRAFT"` zár nélkül) és a bulk promote „archive the rest” söprése (`drafts/promote/route.ts:168-192`, „ami még draft”). Ha közben egy promote landol, egy épp cellába tett élő kártya archiválódik; a `draft_archive`-nál ez egy draft-scope-os tokent enged egy elhelyezett kártyához, amit a scope-szétválasztás (`mcp.ts:3578-3583`) meg akar akadályozni.

Kihagyva (kárt nem tudok megnevezni, vagy nem a CAS fogja):
- `updateProdlistRow` (`prodlist.ts:116`): nincs hívója (se route, se MCP; a `prodlist_upsert` az upsertet hívja). Halott kód, a verseny nem érhető el.
- `archive*`/`restore*` az assets, creatives és text-formatting entitásokon: csak `archived_at`-et írnak, nincs kaszkád, a hívó nem dönt az olvasott soron. Egy régi nézetből jövő archive/restore győz egy közben landolt szerkesztés felett, de semmi nem vész el, és visszafordítható.
- `archiveMessages` (bulk archive): a kommentje szerint szándékosan nincs státusz-őr, csak a verzió; visszafordítható. **Robi dönthet úgy, hogy bekerül** a `archiveMessage`-dzsel való egyezés miatt; ehhez savepoint kell, mint a move-nál.
- `restoreMessage`: a parent-first őr a topic/audience sort olvassa. Ez táblák közötti verseny (az `archiveTopic` kaszkádja csak élő MC-t léptet, az archiváltét nem), a CAS nem fogja. Külön lelet.
- Már védett: `updateMessage`, `setMessageVersionNo`, `moveMessages` (1. kör).

**Touches:** az assets, creatives, text-formatting entitás-írók és a `messages.ts` négy írója (`promoteDraft`, `deleteDraft`, `deleteMessages`, `archiveMessage`). Szomszédok: `src/lib/entity-route.ts` (a `{ok:false, current}` → 409, `current: null` → 404, nem változik), `drafts/[id]` DELETE, `drafts/[id]/promote`, `drafts/promote`, `messages/[id]` DELETE, `messages/bulk-delete`, `promote.ts` (`promoteCreative`), MCP `creative_update`, `draft_archive`, `draft_promote`, `mc_remove`; a UI 409-ága (`useRowAutosave`, `MediaEntityDialog`). Szerződés: REBUILD_SPEC §4 és §8.2: „Write endpoints require `If-Match` … mismatch → 409 with current version + row”, és a tesztszerződés: két írás ugyanazzal az If-Match-csel, „one returns 200, one returns 409”. **A spec fájlt ebből a sessionből nem tudtam megnyitni** (a Drive-mappa olvasása EPERM-et ad); az idézet a feladatleírásból és a 2. kör tervéből van, ami 2026-11-25-én olvasta. Szemantikai modell nincs, ami lefedné.
**Door:** kétirányú (`git revert`), csak kód: nincs migráció, nincs adatírás. Hatósugár: a hét író. Ami eddig csendben felülírt vagy törölt, az most 409-et kap (a `promoteDraft` ütközésre ma is `MessageError`-t dob, ami a route-on 400; ez nem változik). A UI és az MCP a 409-et már kezeli.

**Jóslat:** minden érintett UPDATE/DELETE WHERE-jébe `version = <a döntés alapjául olvasott verzió>` kerül. Ha nem jön vissza sor: újraolvasás, és a függvény meglévő hibaalakja a friss sorral (`{ok:false, current}`; törölt sornál `current: null` → 404). Részletek:
- `promoteDraft`: `version = draft.version` (ha van If-Match, az ugyanez; ha nincs, így is fogja a dupla promote-ot, mint a move `version = source.version`-je). Ütközésre a meglévő „changed since you loaded it” `MessageError`.
- `deleteDraft`: `DELETE … RETURNING`; ha nincs sor, újraolvasás, és a meglévő okok sorrendben: `not_found` → `not_a_draft` → `version_conflict`. A visszaadott sor a ténylegesen törölt sor (az audit `before`-ja így igaz).
- `deleteMessages`: soronkénti verzió-predikátum. Ha kevesebb sor törlődik, mint amennyit a pre-pass feloldott, a köteg egésze visszagörgetődik egy savepointban (a route tranzakciója különben a részleges törlést commitolná), a válasz `version_conflict` az első elmaradt sor friss állapotával.
- `promoteCreative`: kódváltozás nélkül megjavul, mert az `updateCreative` CAS-a a meglévő `PromoteError`-ágat sütteti el, és a tranzakció a létrehozott MC-t visszagörgeti.
Ami nem változik: a sikeres utak, a route-ok, az MCP-szövegek, a meglévő tesztek. Ismeretlen: semmi, amit előre látnék.
**Seam:** az entitás-függvények (`updateAsset`, `updateCreative`, `updateTextFormatting`, `promoteDraft`, `deleteDraft`, `deleteMessages`, `archiveMessage`), a W2b-nél a `promoteCreative`. Tesztek: új `tests/integration/api/entity-write-races.test.ts` (W1–W3), a `messages`-írók a meglévő `message-write-races.test.ts`-be. A `LockedTable` kap `"assets" | "creatives" | "text_formatting"`-et. Az elvárt értékek a szerződésből és a teszt saját, literális közbeírásából jönnek (pl. a mutate `comment = 'B', version = 2`-t ír), nem a kód számolja.

### Szeletek
- [x] **S1 Assets, creatives, text-formatting.** Piros tesztek előbb: (W1) asset PATCH vs közbeírt mentés → ma 200 és `A` marad, az elvárt `ok:false`, a friss sor `B`-vel; (W3) ugyanez text-formattingra; (W2a) ugyanez creative-ra; (W2b) két promote: a vesztes `PromoteError`, nem marad utána MC, a kreatív a nyertes MC-jére mutat. Javítás: CAS a három UPDATE-ben.
- [x] **S2 `promoteDraft`, `deleteDraft`, `archiveMessage`.** Piros tesztek: (W4) promote vs közbeírt `landing_url`-szerkesztés → ma átmegy régi LP-s trafficking-URL-lel; (W5) draft-törlés vs közben futó promote → ma a kártya végleg törlődik, elvárt `not_a_draft` és a sor megvan; (W7) archive vs közben futó promote → ma az élő kártya archiválódik, elvárt `ok:false`, a kártya él. Javítás a fenti szerződéssel.
- [x] **S3 `deleteMessages`.** Piros teszt: kétsoros bulk delete (a route-hoz hasonlóan tranzakcióban), az egyik sor közben ACTIVE lesz → ma mindkettő törlődik, elvárt `version_conflict`, és mindkét sor megvan. Javítás: verzió-predikátum + savepoint.
- [x] **S4 Ellenőrzés:** `npx tsc --noEmit`, `npm run lint`, `npm test` (`docker start mm6-test-pg`); review-szakasz; patch bump-javaslat (nem emelem); commit.

**Planning review:** nem kell (nincs új réteg, séma, auth vagy deploy); kétirányú, kis hatósugár, a diffet magam nézem át a terv ellen.
**Robi dönt:** (1) a fenti W1–W7 lista így jó-e; (2) bekerüljön-e az `archiveMessages` (bulk archive) a paritás miatt (javaslatom: nem, mert kárt nem tudok megnevezni); (3) a halott `updateProdlistRow`: maradjon (javaslatom), vagy külön szeletben törlés.
**Robi döntése (2026-11-25): „Mehet így”** — W1–W7 a terv szerint, az `archiveMessages` kimarad, az `updateProdlistRow` marad.

### Review (2026-11-25)

**Ami elkészült** (commitok `81eaa39` S1, `4c9ac5b` S2, `0c9e27a` S3; nincs push, merge, bump vagy deploy):
- `updateAsset`, `updateCreative`, `updateTextFormatting`: a WHERE-ben `version = expectedVersion`; ha nem jön vissza sor, a friss sor (`{ok:false, current}`), a route-on 409, törölt sornál 404.
- `promoteCreative`: kódváltozás nélkül javult. A vesztes promote a meglévő „changed concurrently during promotion” ágon áll meg, és a tranzakciója a létrehozott MC-t és auto-topicot visszagörgeti.
- `promoteDraft`: a WHERE-ben `version = draft.version` (az olvasott verzió, If-Match-csel vagy anélkül); ütközésre a meglévő „changed since you loaded it” `MessageError` (a route-on 400, mint eddig); törölt sornál „not found”.
- `deleteDraft`: `DELETE … WHERE version = expected RETURNING`; a visszaadott sor a ténylegesen törölt (az audit `before`-ja). Ha nem törölt: friss olvasásból `not_found` / `not_a_draft` / `version_conflict`.
- `archiveMessage`: a WHERE-ben `version = expectedVersion`; ha nincs sor, a friss sor.
- `deleteMessages`: soronként `id = … and version = …`; ha egy sor kimarad, `version_conflict` a friss sorral, és egy savepoint a már törölt sorokat is visszagörgeti (`RemoveConflict`, a move `MoveConflict`-jának mintájára).
- `tests/helpers/row-lock.ts`: a `LockedTable` kapott `assets`, `creatives`, `text_formatting` értéket.
- Tesztek: új `tests/integration/api/entity-write-races.test.ts` (4), a `message-write-races.test.ts` +6 (promote landing-URL-szerkesztés ellen, dupla promote If-Match nélkül, draft-törlés promote ellen, draft-törlés szerkesztés ellen, draft-scope-os `draft_archive` promote ellen, bulk purge ACTIVE-ra váltás ellen).

**Piros előbb:** mind a 10 új teszt a jósolt tünettel bukott a javítás előtt: a késve érkező mentés átment (`expected true to be false`) asset/creative/text-formattingnál; a vesztes `promoteCreative` MC-vel és linkkel lefutott; a két `promoteDraft` lefutott (régi LP-vel, illetve a cellát átírva); a `deleteDraft` törölte az elhelyezett kártyát, illetve a szerkesztett draftot; a `draft_archive` archiválta az elhelyezett kártyát; a purge mindkét kártyát törölte. Mutációval ellenőrizve: a `deleteMessages` savepointja nélkül a purge-teszt piros (a második kártya törlődik).

**Ellenőrzés:** `npx tsc --noEmit`: 0 hiba. `npm run lint`: 0 error, 145 warning (ugyanannyi, mint a 2. kör után); a változott fájlokon az eslint üres. `npm test` (`mm6-test-pg`): 134 fájl / 1267 teszt, mind zöld, rc 0 (előtte 133 / 1257, vagyis +1 fájl, +10 teszt).

**Jóslat vs. eredmény:** bejött. Előre nem láttam, de a tervben már benne volt: a `deleteMessages`-nél a CAS önmagában nem elég, a savepoint kell, mert a bulk-delete route tranzakciója a részleges törlést commitolná. A `promoteDraft` hibaüzenete egy friss olvasás után dől el (törölt sor = „not found”).

**Önellenőrzés a terv ellen (kétirányú ajtó, kis hatósugár):** a diff a tervezett hét író, a helper és a két tesztfájl, semmi más. A route-ok, az MCP-szövegek és a UI nem változtak. A kihagyott írók (archive/restore az assets, creatives, text-formatting entitáson, `restoreMessage`, `archiveMessages`, a halott `updateProdlistRow`) érintetlenek.

**Nyitott (nem ebben a szeletben):**
- [ ] `restoreMessage`: a parent-first őr és egy `archiveTopic`/`archiveAudience` között táblák közötti verseny (a kaszkád csak élő MC-t léptet), így egy élő MC kerülhet archivált topic alá. A CAS nem fogja.
- [ ] `deleteMessages`: a creative-link őr (`listCreativesByMc`) szintén táblák közötti olvasás; egy közben linkelt kreatív árva hivatkozást kaphat.
- [ ] `promoteDraft` ütközésre 400-at ad, nem 409-et (régi viselkedés, nem változott). Ha a UI-nak a 409 kell a „reload” ághoz, az külön route-szelet.
- [ ] A CAS csak a `version`-t léptető írásokat látja. Ahol egy író a sort a mentésszámláló léptetése nélkül írja (a topic-reorder ilyen volt), ott a verseny továbbra is csendes.
- [ ] **A lecke helye (Robi dönt, a 2. kör javaslata áll):** ez a harmadik kör ugyanebből. (1) egy teszt vagy lint-szabály, ami minden `expectedVersion`-t kapó entitás-függvény írásában megköveteli a `version` predikátumot; (2) ha az nem megy, egy sor egy írás-standardba a `db-reads.md` mellé.

**Verzió:** `6.135.1` → `6.135.2` (patch: hibajavítás, nincs új route, séma vagy felhasználónak látható funkció). Robi: „Merge + bump” (2026-11-25); `package.json` és `CHANGELOG.md` frissítve, a main-be `--no-ff` merge-dzsel. Push és deploy nincs.

