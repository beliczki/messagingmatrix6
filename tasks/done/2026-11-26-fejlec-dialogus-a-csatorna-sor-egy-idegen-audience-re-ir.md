## 2026-11-26 — Fejléc-dialógus: a csatorna-sor egy idegen audience-re ír (KÉSZ, 6.139.0, ÉLŐ mindkét tenanton 2026-11-26 óta; Robi: „A, és mehet K2”, „6.139.0 (minor)”)

A 6.138.0 review „Régi, talán komoly” pontja (lásd fent). Ág: `claude/header-dialog-channel-row`, a `claude/autosave-editors` `59441fd`-jéről (Robi: „Igen, 59441fd-re”). A hiba a main-en (6.137.0, élő) is megvan: a régi dialógus ugyanígy `/api/audiences/${committed.id}`-ra PATCH-el.

**A mechanizmus egy mondatban:** a közönség-tengely a csatornákat Audience-alakú helyettesítőként mutatja (`channelToAudience`, `matrix/types.ts:48`: a csatorna saját id-ja, beégetett `version: 1`), a `HeaderDetailDialog` pedig minden `kind="audience"` sort az audiences tábla sorának vesz: oda ír, a válaszát tárolt sornak veszi, és a szerkesztési munkamenetét `audience:<id>` kulccsal azonosítja.

**Piros tesztek (a mostani kódon, futtatva):** `tests/components/header-detail-dialog.test.tsx`, „HeaderDetailDialog on a channel row”, 3/3 piros, a régi 5 zöld.
1. A Name szerkesztése után 400 ms-mal: `expected [ 'PATCH /api/audiences/7 If-Match:1' ] to deeply equal []`. Ez maga a hiba. Ha a 7-es audience az 1-es verzión áll, a mezőit felülírja. Ha nem, 409 jön, a Reload az idegen audience-t tölti be, és a következő gépelés már annak a saját verzióján írja felül.
2. Testvér: ha a téves mentésre a szerver a valódi 7-es audience-szel válaszol (`channel: null`), a `committed` az lesz, az `isChannelRow` (`HeaderDetailDialog.tsx:372`) hamis, és megjelenik a Delete gomb. Ha a csatorna oszlopán nincs kártya, a törlés a `/api/audiences/7/hard-delete`-re megy, az idegen audience verziójával.
3. Testvér, látens: a 7-es csatorna és a 7-es audience munkamenet-kulcsa ugyanaz (`audience:7`, `HeaderDetailDialog.tsx:250`). Csatornáról az 1-es verziójú 7-es audience-re váltva a dialógus a csatornát mutatja tovább (`expected 'Display' to be 'Seven'`), mert a reducer azonos kulcsnál a nem újabb verziót figyelmen kívül hagyja. Ma a felületen nem érhető el: a dialógus modális, és két sor között lebomlik. A tesztben a dialógus újrarenderelése hozza elő.

A rekey csatorna-soron nem érhető el: a `keyStale` a listából jövő `entity`-ből jön, és a `channelToAudience` nem állítja.

**Szándék a kódban:** a csatorna-sor nem szerkeszthető itt. A `MatrixGrid.tsx:207-215` megjegyzése tudja, hogy az id-k ütközhetnek. Az `isChannelRow` megjegyzése szerint a csatornák „live in their own table and must not be deleted through /api/audiences”, mégis csak a Delete van elrejtve. A csatornák helye a Settings › Channels fül (`/api/channels/[id]` PATCH: code, label, orderIndex; `withAdmin`; nincs `version` oszlop, nincs If-Match). A régi csatorna-audience sorokat a 6.21.0 (`c71831c`, 2026-08-17) `migrateChannelsFromAudiences` törölte az audiences táblából.

**Dokumentum és kód** (REBUILD_SPEC a Drive-on, a fájl 2026-11-26-i):
- A §6.3a („Surfaces an audience or topic for direct edit”) nem említi a csatorna-sorokat.
- A §8.2 szerint „Every row carries a `version` column”; a `channels` táblának nincs.
- A Channels-entitás (6.21.0) a specben nincs leírva.
- Szemantikai modell, ami ezt lefedné, nincs.

**Utak:**
- **A) Csatorna-soron csak olvasható dialógus (ajánlott).** A dialógus abból dönti el, hogy csatorna-sor-e, amit a mátrix megnyitott (`kind === "audience"` és `entity.channel !== null`), nem a tárolt sorból. Csatorna-soron: a bal oldalon csak olvasható mezők (Key, Code, Name, Order, a meglévő `Field` és `readOnlyCls`), egy sor: „Átnevezés: Settings › Channels”. Nincs Autosave-kapcsoló, Save, Cancel, mentésjelző, Delete és rekey. A munkamenet kulcsa `channel:<id>`. Az előnézet-léptető marad. Ez a mechanizmust zárja le: a csatorna-sorról nem indulhat írás az audiences útvonalra, és a három testvér együtt zöldre vált. A diff egy fájl plusz a teszt; a hook és a szerver nem változik.
- **B) Csatorna-sor szerkesztése a `/api/channels/<id>`-n.** Csak a Name (label) lenne szerkeszthető. Ehhez a `channels` tábla `version` oszlopot és a route If-Match-et kapna (séma-migráció, egyirányú ajtó), a hook ugyanis verziózott sort vár, és a §8.2 is ezt írja. A route `withAdmin`, ezért nem admin felhasználónak 403-at adna. Kettőzné a Settings › Channels fület. Most nem ajánlom.
- **C) Csatorna-soron ne nyíljon meg a dialógus** (`MatrixGrid` `onOpenHeader`). A legkisebb diff, de a csatorna-oszlop kártyáinak előnézet-léptetője elveszik, és a dialógus maga hibás marad (a 3 teszt piros marad).

**Touches (A):** `HeaderDetailDialog.tsx` (a csatorna-sor felismerése, a munkamenet kulcsa, a bal panel és a fejléc gombjai). Szomszédok: a `MatrixGrid` `headerDialog`/`headerEntity` (nem változik), a `useVersionedAutosave` (nem változik), a `/api/audiences/[id]` és a `/api/channels/[id]` (nem változik). Szerződés: REBUILD_SPEC §6.3a, §8.2.

**Door (A):** kétirányú (`git revert`), csak kliens. Blast radius: a fejléc-dialógus a csatorna-oszlopokon, mindkét tenanton; az audience- és topic-sorok viselkedése ugyanaz marad. A 6.138.0-val együtt menne ki, az sincs még deployolva. Deploy csak Robi szavára.

**Jóslat (A):**
- Ami változik: csatorna-soron semmi nem megy az `/api/audiences/*`-ra, nincs Delete, a mezők csak olvashatók. A 3 piros teszt zöld lesz.
- Ami nem változik: az audience- és topic-sor mentése; a régi 5 teszt zöld marad. Az előnézet a csatorna-soron is ugyanaz.
- Ismeretlen: ütközik-e ma élesben csatorna-id audience-id-val ugyanabban a kliensben, és írt-e már ilyen mentés idegen audience-re. Ezt csak egy olvasó lekérdezés dönti el (K2).

**Seam:** a `HeaderDetailDialog` komponens, úgy, ahogy a `MatrixGrid` meghívja; a `components` vitest projekt, a `tests/components/dom.ts` keretével, új függőség nélkül.

**Szeletek (A):**
- [x] S0 Piros tesztek: a csatorna-sor PATCH-e, a felbukkanó Delete, az `audience:<id>` kulcs ütközése (3/3 piros, a régi 5 zöld).
- [x] S1 Csatorna-sor csak olvasható, a kulcs `channel:<id>`. Plusz egy teszt: csatorna-soron nincs szerkeszthető mező és Autosave-kapcsoló. A 3 teszt zöld.
  - Kész 2026-11-26: az új teszt előbb piros volt (`expected <input …>`, szerkeszthető mezők voltak). A `HeaderDetailDialog` a megnyitott `entity`-ből dönti el, hogy csatorna-sor-e (`channelCode`, `isChannelRow`); a munkamenet kulcsa `channel:<id>`; a bal panelen az új `ChannelForm` (Key, Name, Code, Order, mind `readOnly`, a meglévő `Field` + `readOnlyCls`; a Name alatt: „An Agentic channel: rename it in Settings › Channels.”); a fejlécben csatorna-soron nincs Autosave, modified, Save, Cancel, és a Delete is a megnyitott sorból dől el. Az új blokknév (`matrix-header-form--channel`) a `component-inventory.md`-ben. A hook és a szerver nem változott.
- [x] S2 tsc, lint, `npm test` (az integrációs csomaggal), a spec §6.3a egy mondattal a csatorna-sorról, bump-javaslat.
  - 2026-11-26: tsc tiszta. `npm test`: 139 fájl, 1348 teszt zöld (az integrációs csomaggal, `mm6-test-pg`; előtte 1344, plusz a 4 új). Lint a két érintett fájlon: 0 hiba, 6 figyelmeztetés, ugyanaz a 6, mint az alapon (`59441fd`), csak 11 sorral lejjebb.
  - A spec (Drive, `mm6-docs/REBUILD_SPEC.md`) §6.3a-ja egy „Channel rows” bekezdést kapott a „Reseed rule” után, „(Robi, 2026-11-26; branch `claude/header-dialog-channel-row`, not deployed yet)” jelöléssel. A Drive-másolat bájtra azonos a szerkesztettel (`cmp`).
- [x] S3 (K2) Olvasó lekérdezés élesben: van-e csatorna-id = audience-id ugyanabban a kliensben, és van-e olyan `audit_log` audience-update, ami ilyen id-ra ment a 6.21.0 óta. Írás nincs.
  - Kész 2026-11-26, a tunnelen át (`localhost:5433/mm6`), `default_transaction_read_only=on` mellett. Megfigyelt adat:
    - Csatornája csak az Erstének van: 6 db, id 1–6 (a `channels_id_seq` 6-on). Telekom, Proficio, demo: 0.
    - Audience-id-k: Erste 282–461 (180 sor, archiváltakkal), Telekom 468–476 (`audiences_id_seq` 476-on). Ütközés ugyanabban a kliensben: 0 sor.
    - `audit_log`, Erste, `audiences`, `entity_id` 1–6: négy sor, mind 2026-04-26-i (`aud1` kulcs: create/update/delete), hónapokkal a `channels` tábla (2026-08-17) előtt. Felülírás nyoma nincs.
  - Ebből (kódból következtetve, nem megfigyelve): ma egy csatorna-sor szerkesztése 404-et kap (`not_found`, a route kliensre szűr), és a dialógus „Save failed”-et mutat; adat nem sérül. Ütközéshez a csatorna-sorozatnak az Erste legkisebb audience-id-jáig (282) kellene nőnie, vagy egy friss adatbázis kellene, ahol mindkét sorozat alulról indul (pl. a teszt-DB, egy új telepítés). A hiba ma látens, a sürgőssége kicsi.

Planning review (Codex + Chief Architect) A-hoz nem kell: csak kliens, nincs új réteg, séma vagy deploy. B-hez kellene (séma).

**Kérdések Robinak:**
- K1: A, B vagy C? Ajánlom: A.
- K2: Futtathatok egy csak olvasó ellenőrzést az éles DB-n (csatorna- és audience-id-k kliensenként, plusz az `audit_log`), hogy kiderüljön, felülírt-e már ez idegen audience-t? Ajánlom: igen, mert ettől függ, kell-e adatot visszaállítani.

**Robi döntései (2026-11-26, „A, és mehet K2”):** K1 = A; K2 igen (eredménye az S3 alatt).

**Review (2026-11-26)**

*Jóslat és eredmény:*
- Bejött: csatorna-soron semmi nem megy az `/api/audiences/*`-ra, nincs Delete, a mezők csak olvashatók; a 3 piros teszt és az S1 új tesztje zöld.
- Nem változott: az audience- és topic-sor mentése (a régi 5 teszt zöld), a hook, a szerver, az előnézet-léptető.
- Az ismeretlen (K2, megfigyelve): ma nincs ütközés, és felülírás nyoma sincs. A hiba élesben látens; ma egy csatorna-sor szerkesztése 404-et kapna (kódból következtetve).
- Amit a terv nem látott előre: semmi új testvér.

*Önellenőrzés a terv ellen* (kétirányú ajtó, kis blast radius, ezért nem kell külön reviewer): a diff a terv A útját valósítja meg, egy komponensfájl plusz teszt, inventory és todo. Nem kért dolog nincs benne.

*Dokumentum és kód, nyitva maradt (Robi dönt):*
- A §8.2 „Every row carries a `version` column” mondata a `channels` táblára nem igaz; a Channels-entitás (6.21.0) a specben nincs leírva.
- Csatorna-soron a fejléc kis címkéje továbbra is „AUDIENCE”. Nem része a tervnek; „CHANNEL” lehetne.

*Bump:* `6.138.0` → `6.139.0` (minor), Robi: „6.139.0 (minor)”. A `package.json` kézzel van átírva, a lockfile érintetlen, és van CHANGELOG-sor. Ok: látható viselkedésváltozás (a csatorna-sor csak olvasható).

*Lecke, javaslat (Robi dönt):* egy helyettesítő sor (más tábla sora egy másik entitás alakjában) annak az entitásnak az írási útjait örökli, amelynek az alakjában megjelenik, hacsak a szerkesztő nem a megnyitott sorból dönti el, hova írhat. Ha még lesz ilyen helyettesítő sor, a `channelToAudience`-hez hasonlóan jelölje magát, és a szerkesztő ebből döntsön.
