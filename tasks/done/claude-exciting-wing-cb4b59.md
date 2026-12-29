## 2026-11-23 — Terv: kérés-törzs méretkorlát (az npm-audit „alapos fix”-e) — Robi review-jára vár

Robi 2026-11-23: „indítsd a zod kártyát, és aztán térjünk át az alapos fixre”. A kis fix (`npm update …`) külön sessionben fut (`claude/exciting-leakey-7043bd` worktree), ez a terv nem nyúl a `package.json`-hoz.

**Touches:**
- Komponens: a HTTP route-réteg (`src/app/api/**/route.ts`, `src/app/share/[id]/comments/route.ts`, `src/app/mcp/route.ts`), a közös wrapperek (`withSession` / `withAdmin`, `src/lib/scoped.ts`), az MCP tool-sémák (`src/lib/mcp.ts`; a tömb-limit **operation contract változás**), a három `messages/bulk-*` route sémája, a `deploy/nginx/` snippetek, és a boxon a két tenant nginx vhostja.
- Szomszédok: mögötte a zod-validálás és az entity-réteg; előtte az nginx és (az `/mcp`-n) az SDK saját 4 MiB-os korlátja.
- Dokumentum: `REBUILD_SPEC.md` (Drive `mm6-docs/`, 2026-09-06) §4 Backend API, §4.4 Files & uploads, §4.9a Monitoring ingest. **A spec nem mond semmit a kérés-törzs méretéről**: ez lelet, nem hiány, amit kitalálással töltök ki. A limit értékei új szabály, Robi dönt. Szemantikai modell nincs.

**Mechanizmus (egy mondat):** az appban egyetlen kérés-törzsnek sincs mérethatára, minden route a teljes törzset memóriába olvassa (`req.json()` 31 fájlban, `req.formData()` 4-ben, `req.text()` 1-ben), mielőtt bármit ellenőrizne, és az egyetlen korlát az nginx szerverszintű `client_max_body_size 200M`-je (mindkét vhost, location-szintű felülírás és `limit_req` nincs; a boxon olvasva 2026-11-23). Proxy/middleware fájl nincs, ezért a Next 10 MiB-os `proxyClientMaxBodySize`-a sem érvényes (a `node_modules/next` 16.4.5 kódja szerint csak a proxy-hoz klónozott törzsre hat).

**Testvérek (ugyanez a mechanizmus):**
1. **Új, belépés nélküli:** a `POST /api/render/public` és a `POST /api/auth/login` bármilyen auth vagy ellenőrzés előtt `req.json()`-t hív; a `POST /share/[id]/comments` egy érvényes share-id után (a share-linkek nyilvánosak). Bárki küldhet 200 MB-ot.
   - **Mérve helyben, 2026-11-23** (csak `new Request(…).json()`, Node 24.13.1, nem a teljes app; a box Node 20.20.2): 50 MB → +203 MB heap, 863 MB RSS, 0,5 s; 100 MB → +402 MB heap, 1415 MB RSS, 1,1 s; 190 MB → +761 MB heap, 2149 MB RSS, 2,5 s blokkolt event loop.
   - A pm2 `max_memory_restart` 900 MiB (erste) és 700 MiB (telekom), a box-on kb. 2,2 GB available (2026-11-04-i jegyzet). Következtetés, nem megfigyelés: egy névtelen 100 MB-os kérés valószínűleg pm2-restartot vált ki, néhány párhuzamos kimerítheti a box memóriáját. Élesben szándékosan nem próbáltam (az DoS lenne a production ellen).
2. **Ismert, belépés után:** a zod 4.4.1 `issues`-robbanása (2026-11-04-i mérés, archív C). A kis fix javítja a zod-ot, de a korlátlan tömböket nem.
3. **Feltöltések:** a `req.formData()` a teljes multipart törzset puffereli, és csak utána jön az 50 MB-os ellenőrzés (`files/upload`, `import/xlsx`); az `adform-snapshots` és a `monitoring/import` route-ban méret-ellenőrzés egyáltalán nincs.
4. **Template-írás:** a `PUT /api/templates/[name]/[file]` (admin) `req.text()`-tel korlát nélkül olvas.
5. **Tömbök:** 18 korlátlan bemeneti zod-tömb: az `mcp.ts`-ben 14 (a 17 `z.array`-ből 2 az `outputSchema`-ban van, 1 a `preview_generate` `.max(20)`-a), és a bulk-copy 2, a bulk-move 1, a bulk-delete 1. Ez egyezik a 2026-11-04-i jegyzettel; az első számolásom (20) a két kimeneti sémát is beleszámolta. Az MCP-n a 4 MiB-on belül egy `read` token string-tömbje 1,5 GB heapet foglalt (2026-11-04, archív C).

**Megoldás (v3, a második review-kör után; a gate-ről Robi döntött 2026-11-23: „Ötvözet”):**
- **Él (nginx, a boxon):** szerverszinten `client_max_body_size 1m`; `location ^~ /mcp` 5m (az SDK legfeljebb 4 MiB-ot olvas); horgonyzott regex a négy feltöltési route-ra (`^/api/(files/upload|import/xlsx|adform-snapshots|monitoring/import)$`) 60m (50 MB fájl + multipart-overhead); `^/api/templates/[^/]+/[^/]+$` 5m. A gate és a proxy-fejlécek közös snippetbe kerülnek: `deploy/nginx/mm6-proxy-common.conf`. Ez a repóba mehet, mert nincs benne port; a két maintenance-snippet már ott van, és a boxon lévő példány egyezik a repóéval (`cmp`, 2026-11-23). A vhost-diff portokat tartalmaz, ezért nem kerül a repóba: a review-kérésben van (`~/agent-bus/requests/20261123-1125-mm6-body-size-limit-v2.md`).
- **App, a mechanizmus helye — az „ötvözet”, v3:**
  - A `limitBody(req, maxBytes)` (`src/lib/body-limit.ts`) a `withSession` / `withAdmin` wrapperben **a handler meghívása előtt** olvassa végig a törzset, bájtszámlálóval. A `Content-Length`-előszűrés ezt is megelőzi, még a `readSession` előtt fut.
  - Ha a törzs túllépi a limitet, a wrapper lezárja a forrást, és 413-at ad (`{ error: "payload_too_large", maxBytes }`). **A handler ilyenkor le sem fut, tehát mellékhatás sincs.**
  - A limit alatt a handler egy új `NextRequest`-et kap a már beolvasott bájtokkal. Ebben az eredeti fejlécek (a multipart boundary-vel együtt), a cookie-k, a `nextUrl` és a `signal` is benne vannak.
  - **Miért v3:** a v2-ben a handler a lenyelt limit-hiba után még írhatott. A Codex egy memóriában futó próbával megmutatta: a `POST /api/drafts` 413-at adott, közben a `createDraft` és a `writeAudit` egyszer lefutott (`req.json().catch(() => null)` → `{}` → `createDraft`). A CA ugyanezt jelezte; szerinte kb. 75 `.catch`-es body-olvasás van a kódban.
  - A v3-ban a túlcsordulás el sem jut a handlerig, ezért nem kell külön hibatípus vagy jelző, és a wrapper nem nyúl a válaszhoz (az `/mcp` SSE-streamjéhez sem).
  - Ára egy másolat a limitig (alapból 1 MiB; a feltöltéseknél 60 MiB, amit a `formData()` ma is a memóriában tart).
  - 411 nincs. `Content-Length` nélkül a gate a limitig olvas, és csak utána utasít el.
  - A `withSession` / `withAdmin` alapból 1 MiB; `{ maxBodyBytes }` opció a négy feltöltéshez (60 MiB) és a template-íráshoz (5 MiB). A három nyilvános route és az `/mcp` közvetlenül hívja. GET/HEAD és törzs nélküli kérés kimarad. A 31 + 5 (`entity-route.ts`) hívási hely nem változik.
  - Az első héten minden app-413 naplózódik route-tal és bájtszámmal (CA). Az nginx 413-ai az nginx access logban látszanak (status 413).
  - Prototípus (v2, helyben, a Next 16.4.5 `NextRequest`-jén): a bájtszámláló 1,13 MiB után megáll, és lezárja a forrást; a limit alatt a JSON, az UTF-8 és a multipart ép marad. A route-runtime-ban még nem próbáltam, ezt S0 mutatja meg.
- **Tömbök: sima `.max(n)` a javított zodon, `boundedArray` nélkül.**
  - A v2-es `boundedArray` (`z.unknown()…pipe(…)`) a Codex szerint az MCP `tools/list`-ben `"sizes": {}`-t hirdetne: a tömb-típus és az elem-séma elveszne. A Settings → MCP másik konverziót használ, ezért ott nem látszana.
  - **Helyben megfigyelve a zod-session worktree-jében (zod 4.6.7):**
    - `z.array(el).max(50)` 501 hibás elemmel → 1 issue, 0 elem-hívás;
    - kb. 4 MiB-nyi (2 097 152) hibás elemmel → 1 issue, 0 elem-hívás, +16 MB heap (ez maga a tömb), 2 ms.
    - A 4.4.1-en ugyanez 502 issue, illetve 501 elem-hívás volt.
  - Tehát a javított zodon a `.max()` már az elemek előtt elutasít, és a séma `maxItems`-ként hirdeti a limitet. **S3 a zod-patch merge-e után jön**, a teszt pedig a `tools/list`-en keresztül fut (tömb-típus, elem-séma, `maxItems`, a meglévő `min` és `optional` is megmarad), a zod-session mentett `tools/list` baseline-jához mérve.
  - A limitek műveletenként:
    - `sizes` (`get_mc_preview_files`, `show_mc_previews`, `show_draft_previews`, `generate_test_creative`, `draft_update`): méretenként egy elem. A repo template-jeiben 3–4 méret van, élesben nem tudom → 50.
    - `show_mc_previews.variants`: egy betű a–z-ig (`mc_create` szerződés) → 26.
    - `preview_generate.mc_labels`: marad 20.
    - Batch-tömbök (`prodlist_upsert.rows`, `audience_create_batch`, `topic_create_batch`, `mc_create_batch`, `mc_update_batch`, `mc_copy_batch` ×2, `mc_move_batch`, REST bulk-copy ×2 / bulk-move / bulk-delete): batch-méret szerződés nincs. A legnagyobb eddigi batch ismeretlen; S0-ban az `audit_log`-ból DB-oldali aggregálással nézem meg (`db-reads.md`). Addig 500.
  - A tool-sémák `.max()`-a **operation contract változás**: a Touches-ban és a CHANGELOG-ban is szerepel.
- **Kívül esik, külön tétel:** a `POST /api/drafts` olvashatatlan törzzsel is üres draftot hoz létre (`.catch(() => null)` → `{}`). Ez nem a méretkorlát hibája, és a v3 után a túlcsordulás nem éri el. Hogy szándékos-e (üres „új draft”), az Robi döntése.

**Door:**
- S1 (nginx): a globális definíció szerint egyirányú, mert `git revert` nem vonja vissza (a vhost nincs a repóban, és a repo nyilvános, a portok nem kerülhetnek bele). A visszaállítás olcsó: a két vhost mentése, `nginx -t && systemctl reload nginx`, másodpercek. Hatókör: mindkét tenant minden kérése. Ezért külön reviewer nézi a diffet.
- S2–S4 (app): kétirányú (git), de a hatókör széles: deploy után minden POST/PUT/PATCH mindkét tenanton átmegy a gate-en, és egy túl alacsony limit legitim mentést törne 413-mal.
**Prediction:**
- Változik:
  - a limit fölötti törzs 413-at kap. `Content-Length`-tel azelőtt, hogy az app bármit beolvasna; nélküle a limitet átlépő chunk után. A handler nem fut le, írás nincs.
  - Az nginx HTML 413-at ad, az app JSON-t.
  - A `.max()` fölötti tömb az elemek validálása előtt hibát kap: a REST-en 400, az MCP-n HTTP 200 `result.isError: true`-val, 0 tool-handler-hívással (Codex v3).
  - Az MCP `tools/list` a tömböknél `maxItems`-et hirdet.
- Ugyanaz marad: minden mai legitim kérés (UI-mentések, 50 MB-ig feltöltés, MCP-hívások, az `/mcp` SSE-streamje), és a `tools/list` a `maxItems`-en kívül bájtra azonos. Mutatja: a teljes `npm test` zöld, a `tools/list`-diff, deploy után a `/login` 200, egy share-oldal 200, egy szokásos mátrix-mentés mindkét tenanton.
- S0-ban pirosnak várom, utána zöld (még nem futott, tehát nem megfigyelés):
  - route-szintű vitest: `POST /api/render/public` 2 MiB-os törzzsel → 413; ugyanez az `auth/login` és a `share/[id]/comments` route-ra;
  - **413 és nincs mellékhatás:** `POST /api/drafts` a limit fölött → 413, a `createDraft` és a `writeAudit` 0-szor fut (Codex); ugyanez a visszaállítási utakon (`messages/[id]/restore` és az `entity-route.ts` restore-ja; a Codex „If-Match restoration paths”-ként említi, az `If-Match` fejlécet a kód a `drafts/[id]`-ben olvassa);
  - wrapper-teszt: a forrás a limit után nem olvasódik tovább; a `Content-Length`-előszűrés a `readSession` előtt fut; a cookie-k, a `signal` és a multipart átmegy;
  - zod (a javított verzión): bulk-copy 501 labellel → 400, 0 elem-hívás.
- Ismeretlen:
  - a legnagyobb legitim törzs route-onként (S0, a hívási helyekből; ami 1 MiB fölé mehet, **S1 előtt** az nginx- és az app-limitbe is bekerül);
  - hogy a valódi Next route-runtime-ban a forrás lezárása teljes 413-választ ad-e, kapcsolat-reset nélkül (S0, `next start` helyben);
  - a legnagyobb eddigi batch (S0, `audit_log`).

**Seam:** a `limitBody`, a `withSession` / `withAdmin` (`src/lib/scoped.ts`), a három nyilvános route handlere, a `POST /api/drafts` handlere, és az MCP `tools/list`.

**Tesztek (S0-ban írom):**
- pontosan a limit és limit + 1 bájt; chunked, `Content-Length` nélkül; üres törzs; UTF-8 többbájtos karakter (a bájtot számolja); `withAdmin`; multipart; `/mcp` SSE-vel;
- „413 és nincs írás” a drafts és a restore route-on;
- a `tools/list` megmaradó sémái.
- Reprodukció egy izolált helyi appon (`next start` a teszt-DB-vel): 100 MB-os POST a `/api/render/public`-ra, a folyamat RSS-e előtte és utána, és a válasz teljes-e. Élesben nem.

**Szeletek v3** (S0 → S1-review → S1 → S1b → S2 → S3 → S4; S3 a zod-patch merge-e után):
- [ ] **S0** Tesztek + a helyi reprodukció; az `audit_log`-ból a legnagyobb batch (DB-oldali aggregálással, `db-reads.md`); a `monitoring/import` és az `adform-snapshots` legitim maximuma; a 31 + 5 hívási hely legnagyobb legitim törzse. Ha bármelyik 1 MiB fölé mehet, a limitje S1 előtt az nginxbe és az appba is bekerül. Alkalmazáskód még nem változik.
- [ ] **S1-review** A két vhost teljes, effektív konfigja (`nginx -T`, benne `grep client_max_body_size`, hogy a `nginx.conf` és a `conf.d` ne írja felül) és a `mm6-proxy-common.conf`, a mentéssel és a visszaállítással, külön reviewernél, **S1 előtt**. A `proxy_request_buffering` mindenhol marad alapértelmezett (on).
- [x] **S1 — KÉSZ 2026-11-23 16:21 UTC** (Robi: „Igen, mehet mindkettő”; a B box-sessionnek előtte és utána is szóltam):
  - Mindkét vhost valódi fájlja a review-zott eredetivel egyezett (sha), az időbélyeges mentés után cseréltem. A `sites-enabled` symlinkek érintetlenek, `nginx -t` rendben, reload. Az `nginx -T` szerint: szerverszinten 1m, `/mcp` 5m, feltöltés 60m, template 5m.
  - A közös snippet a repóban van (`deploy/nginx/mm6-proxy-common.conf`), a boxon lévő példány egyezik vele (`cmp`).
  - Ellenőrzés mindkét tenanton, írás nélkül:
    - 2 MiB-os POST a `/api/render/public`-ra → 413;
    - kis login-POST → 401;
    - 49,9 MiB-os feltöltés session nélkül → 401;
    - 2 MiB-os POST az `/mcp`-re → 401, 6 MiB-os → 413;
    - 2 MiB-os template-PUT → 401;
    - `/login` 200, `/_next/image` 404.
  - Az erste `/artifacts/` 403, a `/__deploy-status.json` 404, mindkettő ugyanaz, mint előtte. Az nginx error logban csak a próbák „too large body” sorai és az `/artifacts/` próba sorai jelentek meg. A pm2 appok online, egyik sem indult újra; a brain 200.
  - Nem próbáltam élesben: a maintenance-oldalt, mert az a felhasználóknak is megjelent volna. A config szerint minden proxyzó location behúzza a gate-et.
  - Az eredeti terv lépései:
  - időbélyeges mentés, `nginx -t`, reload;
  - utána mindkét tenanton: 2 MiB-os POST a `/api/render/public`-ra 413; egy kb. 49,9 MB-os feltöltés átmegy; a `/login` 200; az `/mcp` 401 token nélkül; a maintenance-oldal továbbra is megjelenik;
  - visszaállítás: a mentés vissza, `nginx -t && systemctl reload nginx`;
  - az infra-map Box B sorát a gazdája (Learning) frissíti, jelzem neki.
- [x] **S1b — KÉSZ 2026-11-23 16:30 UTC** (Robi: „Jöhet az S1b - Igen, mehet”; a B box-sessionnek előtte és utána is szóltam, az infra-map miatt a Learningnek is):
  - Mindkét tenant `ecosystem.config.cjs`-ében `args: "start -H 127.0.0.1 -p <port>"`.
  - A lépések tenantonként: mentés a `/root/pm2-backup/`-ba (a pm2 dump és mindkét ecosystem-fájl, `*.s1b-20261123-162905`), `mm6-maint on`, `pm2 delete`, `pm2 start ecosystem.config.cjs --only`, várás a `127.0.0.1:<port>/login` 200-ára, végül `mm6-maint off`.
  - Telekom 16:30:02–09, 7 s a maintenance-oldal mögött; erste 16:30:36–39, 3 s. `pm2 save` 16:31:21: a dumpban mindkét új indítóparancs benne van, a régi MM két bejegyzése továbbra is `stopped`.
  - Ellenőrzés a boxon belülről, előtte → utána: a listener `*:<port>` → `127.0.0.1:<port>`. A `[::1]:<port>` és a publikus IP `:<port>` 200 → kapcsolat elutasítva. A `127.0.0.1:<port>` 200 → 200.
  - Kívülről, az nginxen át mindkét tenanton változatlan: `/login` 200, `/` 307 → `/login`, `/_next/image` 404, `/api/config` 401, `POST /mcp` 401. Az app saját `Location`-je relatív, a `-H` nem változtatta meg.
  - Mindkét új folyamat tart Postgres-kapcsolatot. A két app és az nginx error logjában nincs új sor. Restart 0, Node 20.20.2.
  - A kódban semmi nem hívja az appot `localhost`-on: a `preview-shooter` és a `mm6-deploy` is a `127.0.0.1`-et használja. Az abszolút URL-ek az `x-forwarded-host` / `Host` fejlécből jönnek, a `req.url` hosztja csak tartalék.
  - **A tervtől eltérően** az újraindítás `mm6-maint on/off` közé került, ahogy a `mm6-deploy`-ban is. Így a kiesés alatt a maintenance-oldal jelent meg, nem 502. Az oldalt közben nem kértem le, ezért a gate-et ez sem igazolja élesben.
  - **Prediction vs observed:** a terv kb. 1 s-os kiesést várt tenantonként, a maintenance-oldal 7, illetve 3 s-ig volt fent. A különbség a `pm2 delete` + `start` és a hidegindítás ideje.
  - **Lelet:** az erste pm2-környezetében volt egy shellből örökölt `DATABASE_URL`. A hash-e egyezett a `.env`-ével, tehát most semmi nem változott, és az új folyamat környezetében már nincs ilyen.
    - Valószínű mechanizmus (következtetés, nem megfigyelés): az AGENTS.md migrációs lépése, `export $(grep '^DATABASE_URL=' .env | xargs) && npm run db:migrate`, utána ugyanabban a shellben `mm6-deploy`. Ennek a `pm2 restart --update-env`-je a shell változóit beégeti a pm2 env-be. A Next a `.env`-ből nem írja felül a már meglévő változót, ezért egy későbbi `.env`-csere csendben hatástalan maradna.
    - Javaslat, Robi dönt: a migráció subshellben fusson, `(export …; npm run db:migrate)`. Ez egy sor az AGENTS.md „Migrations” részében.
  - Mellékes: a `custombrain`-t 16:29:24 és 16:29:44 között valaki más leállította és elindította (új pid), még az első lépésem előtt. Nem én voltam, és nem néztem utána, ki. Az én `pm2 save`-jeim (16:30:36, 16:31:21) már az online állapotát rögzítették.
  - Visszaállítás: a mentett ecosystem-fájlok vissza, ugyanaz a `pm2 delete` / `pm2 start --only`, majd `pm2 save`.
  - Az infra-map Box B sorát a gazdája (Learning) frissíti, szóltam neki.
- **2026-12-17:** az S2–S4 pipáját a `f1fda2ce` (Shares előnézet, 11-24) kód nélkül tette ki, ezért visszavéve `[ ]`-re (a hub lelete, 12-15).
- [x] **S2** `limitBody` + a wrapperek + a három nyilvános route + `/mcp` + 413-naplózás; az `adform-snapshots` és a `monitoring/import` megkapja a hiányzó méret-ellenőrzést. S0 tesztjei zöldek.
  - **Kész 2026-12-17** (worktree `great-jang-e48b68`, nem pusholva): `src/lib/body-limit.ts` (`limitBody`, `countBody`, `runWithBodyLimit`, `declaredTooLarge`); a `withSession` / `withAdmin` sorrendje: deklarált hossz → `readSession` → korlátos olvasás → handler. Alapból 1 MiB; `{ body: "upload" }` (60 MiB, számlált stream) a négy feltöltésen, `{ body: "template" }` (5 MiB) a template-PUT-on. A három nyilvános route a `limitBody`-t hívja. Minden app-413 `[body-limit] 413 <metódus> <útvonal> bytes=… maxBytes=…` sort ír.
  - **Eltérés a tervtől, `/mcp`:** az SDK 1.32.1 transportja a bearer-ellenőrzés után maga olvas, bájtszámlálóval (`readRequestBody`, 4 MiB, `Content-Length`-előszűréssel). A route ezért nem olvassa be még egyszer a törzset, hanem rögzíti a limitet (`maxRequestBodySize: MCP_BODY_LIMIT`, 4 MiB), és naplózza a 413-at. Ez a 413-teszt S2 előtt is zöld lett volna (az SDK alapértéke ugyanez), tehát a szerződést őrzi, nem pirosból vált zöldre.
  - **Az S0-teszt egy helyen javítva:** az „auth nélküli kérés” eset `Content-Length`-tel 401-et várt. A v3 sorrend (a terv 311. és 349. sora) szerint a deklarált hossz a `readSession` előtt dönt, ezért ott 413 a helyes válasz. Mindkét változat azt is ellenőrzi, hogy a törzsből egy bájt sem olvasódik.
  - **A `files/upload` „no boundary found” TypeError-ja a route hibája volt, nem a teszté.** A teszt törzse szándékosan nem multipart: a szerződés az, hogy 413 jön, mielőtt bármi parszolna. A route a teljes 61 MiB-ot beolvasta, és csak utána bukott el a parszoláson; a `req.formData()` hibáját nem kapta el, ezért 500 lett volna belőle. S2 után a számlált stream 60 MiB + egy chunk után leáll, és 413 jön. A limit alatti, hibás multipart továbbra is 500-at ad a `files/upload`-on (a másik három feltöltés 400-at). Ez meglévő, külön tétel.
- [x] **S3** (a zod-patch merge-e után, és csak ha a merge-elt lockfile-ban a mért zod-verzió van) `.max(n)` a 18 korlátlan tömbre, egyenként; a meglévő `mc_labels` `.max(20)` marad. A „0 elem-hívás” tesztet a merge utáni lockfile-on megismétlem; `tools/list`-diff a baseline-hoz.
  - **Kész 2026-12-17** (ugyanaz a worktree, nem pusholva). A lockfile-ban és a `node_modules`-ban zod 4.6.7 van. A limitek egy helyen: `ARRAY_LIMITS` (`sizes` 50, `variants` 26, `batch` 500) és `MCP_MAX_TOOL_INPUT_ELEMENTS` (50 000) a `src/lib/body-limit.ts`-ben. `.max()` egyenként: `mcp.ts`-ben 14 tömb (5× `sizes`, 1× `variants`, 8× batch: `prodlist_upsert.rows`, `audience_create_batch.audiences`, `topic_create_batch.topics`, `mc_create_batch.messages`, `mc_update_batch.updates`, `mc_copy_batch.source_mc_labels` és `.target_audience_keys`, `mc_move_batch.moves`), a REST-ben 4 (`bulk-copy` két tömbje, `bulk-move`, `bulk-delete`).
  - **`tools/list`-diff** (a módosítás előtti és utáni dump, a `buildMcpServer`-ből): csak 14 új `maxItems` sor (1× 26, 5× 50, 8× 500), minden más azonos; a tömb-típus, az elem-séma, a `minItems` és az `optional` megmaradt.
  - **Teszt:** `tests/integration/api/array-limits.test.ts`, 9 eset, az SDK Clienten és `InMemoryTransport`-on át. A limit fölött rossz típusú elemekkel: az MCP-hiba nem tartalmaz „expected string”-et, a REST 400 pontosan 1 issue-t ad (`too_big`), tehát az elemek nem validálódnak; nincs írás és audit-sor. 50 000 elem fölött „maximum of 50000 elements”, 40 000-nél siker. A S3-forrásokat `639efe3`-ra visszaállítva 8 piros, 1 zöld (melyik, azt nem jegyeztem fel; limit nélkül csak a „40 000 elem, siker” eset maradhat zöld). Eltérés a tervtől: a `maxToolInputElements` hibája nem JSON-RPC `InvalidParams`, hanem `isError: true` tool-eredmény (az SDK `tools/call`-kezelője alakítja át), a szöveget nézem.
  - **Robinak, döntésre (nem változtattam):** a `mc_copy_batch` két 500-as tömbje szorzatként egy hívásban 250 000 másolatot enged. Ha ez sok, a szorzatra külön limit kell.
  - A Settings → MCP prózája (`McpTab.tsx`) nem állít tömb-limitet; a `maxItems` az automatikus tool-listában megjelenik. Nem kellett hozzányúlni.
  - **Plusz, zod-verziótól függetlenül:** `new McpServer(info, { maxToolInputElements: 50_000 })` a `buildMcpServer`-ben. Az SDK 1.32.1 `validateToolInput`-ja a zod-validálás **előtt** megszámolja a tömbelemeket és az objektumkulcsokat, és a limit fölött `InvalidParams`-ot dob (ellenőrizve: `node_modules/@modelcontextprotocol/sdk/dist/cjs/server/mcp.js` 210–212). Egy teljes mezős `mc_update_batch`-sor kb. 39 elem, tehát az 500-as batch kb. 20 000 elem. A testvér-session (`mm6: JSON body limits…`) szerint a `tools/list`-et nem változtatja. Teszt az SDK Clienten és `InMemoryTransport`-on át, mert a meglévő tesztek közvetlenül a handlert hívják, és kihagyják a `validateToolInput`-ot.
- [x] **S4** Verify (`npm test`, `tsc`, lint), diff-review külön reviewerrel (security), deploy telekom → erste Robi go-jával, az AGENTS.md teljes „After” listájával.
  - **Élesben 2026-12-29: a 6.144.0 a 6.144.1 kiadással ment ki** (Robi: „igen, commitold és mehet a deploy”, „6.144.0-val együtt”, „Mindkettő”), `f2c5ad2`, tag `v6.144.1`; telekom 21:02:56, erste 21:19:40 UTC. Mindkét tenanton: login 2 MiB Content-Length-dzsel és chunked 413 JSON, `{}` 400, nemlétező fiók 401, `POST /api/drafts` 2 MiB session nélkül 401; kívülről `/mcp` és `files/upload` 401, login 2 MiB nginx 413; az error.log-ban csak a várt `[body-limit]` sorok. Bejelentkezve: telekom 15 GET /api 200; erste Generate previews 39 POST 200 és MCP `matrix_status`. Részletek és ami nem készült (a „szokásos mátrix-mentés mindkét tenanton”): `tasks/done/preview-generate-fanout.md`.
  - **Bump: minor (6.133.0).** A v3-körben a CA is visszavonta a patch-javaslatát: az AGENTS.md szerint a felhasználó által látható viselkedésváltozás minor, és a `tools/list` `maxItems` MCP-szerződés-változás. Robi dönt.
    - **2026-12-17:** a 6.133.0 rég foglalt, a mostani verzió `6.143.1`. Javaslat: minor, `6.143.1` → `6.144.0`. Robi dönt.
  - **Verify kész 2026-12-17** (worktree `great-jang-e48b68`, branch `claude/exciting-wing-cb4b59`; a deploy nincs kész, az Robi go-jára vár):
    - tsc 0; lint 0 hiba, 136 figyelmeztetés (ennyi volt előtte is).
    - `npm test` 1488/1489. Az egy hiba a `creative-field-run` „reads a run's audit rows past the 500-row page” esetének 5 s-os időtúllépése (5515 ms, load kb. 18–30). Egyedül futtatva zöld (4319 ms). Route-ot és wrappert nem érint, ezért nem ennek a diffnek a hibája.
    - **Az első teljes futás 96 hibájából 95 az én regresszióm volt.** 17 integrációs tesztfájl kézzel épített objektumot adott a handlernek `NextRequest` helyett, `body` és `signal` nélkül, a wrapper pedig most mindkettőt olvassa. Élő kérésnek mindig van `body`-ja (stream vagy `null`) és `signal`-ja, ezért nem a `body-limit.ts`-t lazítottam: a 17 fájlban a fake helyére ugyanazzal az URL-lel, fejlécekkel és törzzsel valódi `NextRequest` került (`cff1768`). A production-kód nem változott. Az S2-commit előtt csak a célzott teszteket futtattam, a teljes csomagot nem; ezért derült ki csak itt.
    - **Valódi `next start`-próba** (az S0-ból maradt „S2 utánra”). Helyben futott, prod builddel, Node 24.13.1-en; a box Node 24.22.3-at futtat. Egy eldobható DB-t használt (`mm6_bodylimit_probe` a teszt-Postgresen), amit utána töröltem. Mind curl-lel, kapcsolat-reset nélkül (curl exit 0, teljes JSON-válasz):

      | Kérés | Válasz |
      |---|---|
      | `auth/login` 2 MiB `Content-Length`-tel | 413 |
      | `auth/login` 2 MiB chunked | 413; a szerver 1 113 908 bájtot olvasott |
      | `drafts` pontosan 1 MiB | 201 |
      | `drafts` 2 MiB `Content-Length`-tel | 413 |
      | `drafts` 2 MiB chunked | 413; 1 051 456 bájt olvasva |
      | `drafts` 2 MiB chunked, auth nélkül | 401 |
      | `files/upload` 61 MiB `Content-Length`-tel | 413 |
      | `files/upload` 61 MiB chunked | 413; 62 972 660 bájt olvasva |
      | `files/upload` 2 MiB chunked, legitim | 201 |

      - A szerver RSS-e 87 MB-ról 235 MB-ra nőtt.
      - A naplóban minden 413 egy `[body-limit]` sor; a deklarált hosszú kéréseknél a `bytes=` a deklarált hossz.
  - **Független review (friss kontextusú subagent, a diff, a terv és a `security.md` alapján): OK with changes, biztonsági rést nem talált.**
    - Javítva (`cff1768`): a nyilvános route-ok `Content-Length`-es esete most 0 olvasott bájtot vár. A „pontosan a limit” eset azt nézi, hogy a draft `name`-je „fits” (enélkül az olvashatatlan törzs is 201-et adott volna). Mindkettőt mutációval pirosra hoztam: a `limitBody` deklarált-hossz-ellenőrzése nélkül 2 piros, üres törzzsel 2 piros.
    - Tévesnek ítélt lelet: „a stream mód S0-mérés nélkül lett választva”. Az S0 mérte (+102 MB a +201 MB ellen, lent „Feltöltési memória”), és a döntés ott áll. A „Node 20-as próba hiányzik” lelet is tárgytalan: mindkét tenant N4 óta (11-24) Node 24.22.3-on fut.
    - Elfogadott eltérések: a `/mcp` 413-naplója a deklarált hosszt írja, mert a bájtokat az SDK számolja, és `bytes=unknown`, ha nincs `Content-Length`. A `/mcp` a bearer-ellenőrzéskor (`resolveBearerClient`) a hosszellenőrzés előtt írja a `last_used_at`-et, de törzset nem olvas. A wrapper-opció neve `{ body: "upload" }`, nem a tervbeli `{ maxBodyBytes }`.
    - Stream módban a feltöltési handler a limit eldőlte előtt elindul. A négy route ma mind a `formData()` után ír, ezt kód-olvasással és a `files/upload`-teszttel ellenőriztem. Egy jövőbeli, `formData()` előtti írást semmi nem állítana meg; a `body-limit.ts` kommentje figyelmeztet erre.

**Review — body-limit S2–S3 (2026-12-17)**
- **Commitok** (nincs push, deploy, verziószám-emelés):
  - `74a35bb`: S0 piros teszt, pipák vissza;
  - `639efe3`: S2;
  - `04b7163`: S3;
  - `cff1768`: tesztek valódi `NextRequest`-tel, szigorúbb S0-assertek;
  - plusz ez a todo-commit.
- **Jóslat és megfigyelés.**
  - Bejött:
    - limit fölött 413, a handler előtt;
    - auth nélkül 0 olvasott bájt;
    - limit alatt nincs változás (`npm test`, élő `next start`);
    - a `tools/list`-ben csak a 14 `maxItems` változott;
    - a 413 teljes, reset nélkül.
  - Nem jósoltam meg:
    - a 17 tesztfájl kézi request-fake-jei eltörnek;
    - a `/mcp` 413-at az SDK S2 előtt is adta;
    - az S0-teszt egy esete a v3 sorrenddel ütközött;
    - a `maxToolInputElements` hibája tool-eredmény, nem JSON-RPC hiba.
- **Utómunka, külön tételek (nem csináltam meg):**
  1. A `files/upload` hibás multipartra (limit alatt) 500-at ad, a másik három feltöltés 400-at. Ez meglévő hiba.
  2. Az `asset_upload` leírása „max 10MB decoded” `data_base64`-et ígér (`mcp.ts` `ASSET_BASE64_MAX`). Base64-ben ez kb. 13,4 MB-os törzs, de az nginx `/mcp` 5m, az SDK 4 MiB, tehát 3 MB fölötti inline feltöltés ma sem megy át. Ez meglévő: a leírást kell javítani, vagy a limitet emelni. Robi dönt.
  3. A `mc_copy_batch` és a REST `bulk-copy` 500 × 500 = 250 000 másolatot enged egy hívásban. Kell szorzat-limit? Robi dönt.
  4. A kézzel ellenőrzött (nem zodos) tömbök korlát nélkül maradtak. Az `audiences/reorder`-t a reviewer kódban ellenőrizte: 1 MiB-ba kb. 150 000 id fér, ami túllépi a Postgres 65 535-ös bind-paraméter-limitjét, ilyenkor 500 jön (PLAUSIBLE). A topics/keywords reorder valószínűleg ugyanilyen. Ez az S3 18-as listájának testvére.
  5. A `creative-field-run` 500-soros tesztje terhelés alatt túllépi az 5 s-ot (4,3 s egyedül).
  6. Az `adform-snapshots` és a `monitoring/import` a 60 MiB-os kérés-limitet kapta, a másik két feltöltés 50 MB-os fájlonkénti ellenőrzését nem.
- **Tanulság, javaslat (Robi dönt).** Hiba: az S2-t a teljes `npm test` nélkül commitoltam, és egy közös wrapper változása 95 tesztet tört el. Két javaslat, az elsőt ajánlom:
  - (a) Önműködő ellenőrzés: ESLint `no-restricted-syntax` a `tests/`-ben az `as unknown as NextRequest`-re. Még 4 fájl használja, mind wrapper nélküli nyilvános route-on.
    - **Kész 2026-12-17 (Robi kérte):** `eslint.config.mjs`, `tests/**`, error szinten. Mindkét alakot jelzi: az objektum-literál közvetlen castját és az `unknown`-on át menőt is. A `new NextRequest(…)`-et és az `src/`-ben ugyanezt a kódot nem jelzi. A maradék 4 fájl 5 fake-je valódi `NextRequest`-re cserélve; a 4 fájl tesztjei 32/32 zöldek. Lint: 0 hiba, 136 figyelmeztetés; tsc 0.
  - (b) Egy sor az `AGENTS.md` „Workflow notes”-ba: közös wrapper vagy helper változásakor commit előtt a teljes `npm test` fut.

**Nyitott kérdések Robinak:**
1. ~~Gate-típus~~ — eldöntve: ötvözet (2026-11-23). A v3 ezen belül marad, csak a handler előtt olvas.
2. A limitek: JSON 1 MiB, `/mcp` 5m, feltöltés 60m, template-írás 5m?
3. Tömb-limitek: `sizes` 50, `variants` 26, `mc_labels` 20, batch 500 (S0 után véglegesítve)?
4. S1b (`-H 127.0.0.1`) kötelező szelet legyen?
5. Bump: minor vagy patch?

**Planning review:** kérve 2026-11-23 10:55: `~/agent-bus/requests/20261123-1055-mm6-body-size-limit.md`; a válaszok ugyanezen a néven az `~/agent-bus/answers/`-ben (a Codexé `.codex.md`).

### Planning review — Chief Architect: **OK with changes** (2026-11-23 10:57; a Codex még fut)
Tanács, nem utasítás; amit átveszek, Robi jóváhagyásával kerül a szeletekbe.
- **Rangsor:** a belépés nélküli DoS a zod-hiba előtt, és S1 (nginx) jön először. Egyezik a tervvel.
- **Gate:** a `Content-Length`-alapú gate a wrapperekben, nem a streamelő olvasó. Feltétele, hogy az app csak a 127.0.0.1-en figyeljen. **A boxon olvasva (2026-11-23): mindkét app minden interfészen figyel (`*:<port>`), csak a ufw zár** (OpenSSH és Nginx Full engedve). → Új szelet javaslat: **S1b** `next start -H 127.0.0.1` mindkét tenantnál (pm2 indítóparancs), Robi dönt.
- **411:** csak POST/PUT/PATCH-re, és csak ha nincs sem `Content-Length`, sem `Transfer-Encoding`. A gate a `readSession` **előtt** fut, és a teszt bizonyítja, hogy a törzs nem olvasódik be.
- **nginx:** `location ^~ /mcp`, horgonyzott feltöltési regex (`^/api/(files/upload|import/xlsx|adform-snapshots|monitoring/import)$`). A proxy-fejlécek és a maintenance-gate egy közös include-snippetbe kerülnek, amelyet mindhárom location behúz.
- **Limitek:** kiindulásnak rendben vannak. S0-ban a `monitoring/import` és az `adform-snapshots` legitim maximumát külön kell nézni. Az MCP tool-sémák `.max()`-a **operation contract változás**: bekerül a Touches-ba és a CHANGELOG-ba.
- **Rollback és ellenőrzés:**
  - vhost-mentés időbélyeggel, reload előtt `nginx -t`;
  - S1 után 40 MB-os feltöltés **mindkét** tenanton;
  - az első héten a 413-ak naplózása (route + `Content-Length`).
- **Kívül esik, külön tétel:** a box Node 20.20.2-je EOL; `limit_req` a login és a render/public route-ra. Egyik sem ennek a fixnek a része.
- **Bump:** patch elég, Robi dönt.

### Planning review — Codex: **Stop** (2026-11-23) → újratervezés
A „Stop” azt jelenti, hogy ebben a formában nem hajtom végre. A pontjai és amit átvennék:
1. **A `.max()` nem állítja meg az elemvalidálást.** **Helyben megfigyelve (zod 4.4.1):** `z.array(el).max(50)` 501 hibás elemmel 502 issue-t ad, és 501 jó elemnél is mind az 501 elem-validátor lefut. Ha egy hossz-gate jön az elemek **előtt** (`z.unknown().superRefine(…fatal…).pipe(z.array(el))`), 1 issue lesz és 0 elem-hívás. → S3: hossz-gate az elemvalidálás előtt, a sémában (így az MCP SDK validálása is elé kerül). A teszt az elem-validátor hívásszámát nézi (0), nem csak a 400-at. A javított zodon (a zod-session után) újramérem.
2. **Gate: a CA és a Codex ellentmond.** A CA a `Content-Length`-alapú gate-et ajánlja a wrapperekben; a Codex a valódi bájtszámláló olvasót, mert a 411 új szerződés, és az nginx `Content-Length`-garanciája nincs igazolva. **Javaslatom (Robi dönt), a kettő ötvözete:** a `withSession` / `withAdmin` a kérés törzsét egy bájtszámláló streamre cseréli. Így a handlerek `req.json()` / `formData()` / `text()` hívása a limitnél megáll, és a wrapper 413-at ad. Mellé jön egy `Content-Length`-előszűrés az olcsó elutasításhoz. 411 nincs, a fejlécben nem kell megbízni, és a 31 + 5 hívási hely változatlan marad. A három nyilvános route és az `/mcp` ugyanezt a függvényt hívja.
3. **Leltár és tesztek:**
   - Az `src/lib/entity-route.ts` további 5 JSON-olvasást tartalmaz. Ezek a `withSession` alatt futnak, a wrapperes megoldás lefedi őket.
   - Tesztek: pontosan a limit, és limit + 1 bájt; chunked; üres törzs; UTF-8 többbájtos karakter (bájt, nem karakter); `withAdmin`; multipart; MCP.
   - A feltöltés megmaradását egy kb. 49,9 MB-os fájl bizonyítja, nem 40 MB-os.
   - A tömb-limitek műveletenként, indoklással (a feed-limit nem általános batch-szerződés).
4. **Az nginx-diff S1 előtt kap külön review-t:** a konkrét konfig-diffel, a kivételek illesztésével, időbélyeges mentéssel és visszaállítási lépésekkel (a CA közös include-snippetjével együtt). S4 hivatkozik az AGENTS.md teljes „After” listájára.
5. **Bizonyíték-státusz:**
   - A tesztek még nem futottak, ezért nem „megfigyelten pirosak” (fent javítva).
   - S0 egy reprodukáló paranccsal indul egy izolált, helyi appon (`next start` a teszt-DB-vel), nem élesben.
   - A production OOM következtetés marad.
   - A spec (2026-09-06) **elavult lehet**: azóta 31 commit érintette az `src/app/api`, a `scoped.ts` és az `entity-route.ts` fájlokat.

**Következő:** Robi a gate-ről döntött („Ötvözet”). A v2 fent van, és 2026-11-23 11:25-kor újra kiment mindkét reviewernek: `~/agent-bus/requests/20261123-1125-mm6-body-size-limit-v2.md` (benne a portokat tartalmazó vhost-diff, ami a repóba nem kerülhet). Nyitott még a limitek, a tömb-limitek és az S1b.

### Planning review v2 — CA: **OK with changes**, Codex: **Stop** (2026-11-23) → v3 fent
- **Közös fő pont:** a v2-ben a 413-felülírás nem akadályozta meg az írást, ha a handler lenyelte a hibát. A Codex próbája: a `POST /api/drafts` 413-at adott, a `createDraft` és a `writeAudit` közben lefutott. → v3: a wrapper a handler előtt olvas.
- **Codex:** a `boundedArray` elrontaná a `tools/list` sémáját (`"sizes": {}`). → v3: sima `.max(n)` a javított zodon, ahol ez már az elemek előtt elutasít (helyben megfigyelve, zod 4.6.7). S3 a zod-patch után jön.
- **Codex:** a bump legyen minor. **CA:** patch. → Robi dönt, a terv a minort javasolja.
- **CA:** az S1b legyen kötelező; `nginx -T` az S1-review-ban; a `proxy_request_buffering` maradjon alapértelmezett.
- **Mindkettő szerint jó:** az nginx-diff és a snippet-öröklés.
- **v3 review:** kérve 11:50-kor, `~/agent-bus/requests/20261123-1150-mm6-body-size-limit-v3.md`.

### Planning review v3 — Codex: **OK with changes**, CA: **OK with changes** (2026-11-23) — Stop nincs
A végrehajtáskor betartandó pontosítások:
- **Sorrend:** `Content-Length`-előszűrés (csak fejléc) → auth (`readSession` / admin / `resolveBearerClient`, mind csak fejléc) → korlátos olvasás → handler. Auth nélkül a törzs nem olvasódik be (ma is 401 olvasás nélkül). Teszt: auth nélküli kérés `Content-Length` nélkül, a törzs érintetlen.
- **Az új kérés:** `new NextRequest(req.url, { method, headers, body: bytes, signal: req.signal })`. A `content-length` a tényleges bájtszám lesz, a `transfer-encoding` kiesik. A wrapper-teszt a `nextUrl.searchParams`-ot is nézi.
- **A `signal`-átadás nem megszakítás** (Codex próbája): a korlátos olvasás maga álljon le kliens-bontáskor; erre is kell teszt.
- **Feltöltési memória:** S0-ban mérem egy elfogadott, kb. 50 MB-os feltöltés **csúcs-RSS-ét** (a puffer, a `formData()` és a `Buffer.from` együtt; a CA becslése kb. 3×, vagyis kb. 180 MB, a telekom `max_memory_restart`-ja 700 MiB). Ha 250 MB fölött van, a négy feltöltési route a számlált streamet kapja, nem a puffert.
- **Node 20.20.2:** a valódi-Next próbák (teljes 413 reset nélkül, bontás, multipart, `signal`) S0-ban és S2 után is a box Node-verzióján futnak, nem csak a helyi 24-en. A Node-csere (TIP-061) nem ennek a tervnek a része.
- **A drafts- és restore-teszt** `Content-Length` nélküli túlcsordulással is fut, a restore érvényes `If-Match`-csel.
- **`/mcp`:** `tools/call` és a JSON-válasz (`enableJsonResponse`) ép marad; a sorrend ugyanaz, mint fent.
- **Külön tétel, nem ebbe a diffbe:** a write-route-ok `.catch`-es body-olvasásainak listája (CA), köztük a drafts üres-draft viselkedése.
- **S1b:** mindkét reviewer szerint bekerül (a CA szerint kötelező).
- A limitek (1m / 5m / 60m / 5m; 50 / 26 / 20 / 500) kiindulásnak mindkettőjüknek rendben vannak.

**Robi döntése (2026-11-23): „Igen, mind”.** Mehetnek a limitek (JSON 1 MiB, `/mcp` 5m, feltöltés 60m, template-írás 5m), a tömb-limitek (`sizes` 50, `variants` 26, `mc_labels` 20, batch 500, S0 után véglegesítve), az S1b kötelező szeletként, és a bump minor (6.133.0). A deployok és az S1 (nginx) továbbra is külön go-t kapnak.

### S0 — eredmények (2026-11-23)
- **Legitim JSON-törzsek** (élő DB, csak olvasó tranzakció, DB-oldali aggregálás; a hívási helyekkel összevetve):
  - a legnagyobb `config`-érték 3367 bájt, a legnagyobb `messages`-sor JSON-ként 3967 bájt, a legnagyobb `text_formatting`-sor 417 bájt;
  - 3009 message, 189 audience, 102 topic (a két tenant együtt). A reorder- és share-szelekciós tömbök tehát legfeljebb néhány ezer id-ből, néhányszor 10 KB-ból állnak.
  - Az 1 MiB-os JSON-limit így kb. 250× tartalékot hagy. **Egyik JSON-route sem kap kivételt**, az nginx-diff marad.
- **Batch-maximum** (`audit_log`, `bulk_*` sorok, DB-oldalon csoportosítva): `messages bulk_update` 154, `bulk_copy` 147 (ez a létrehozott példányok száma), `bulk_move` 7, `bulk_create` 5. Telekomon nincs bulk-sor. → **a batch-limit 500 marad** (kb. 3× tartalék).
- **Feltöltések** (`uploaded_files`): a creative-ok p99-e 8,8 MB, az asseteké 0,9 MB. Két videó nagyobb 40 MB-nál (61,6 és 53,0 MB, 2026-08-17). Ezek nem a `files/upload` útvonalon jöttek, mert annak az 50 MB-os limitje az első commit óta él; aznap a import-scriptek dolgoztak (`git log` 2026-08-17). A 60m-es feltöltési limit tehát lefed minden legitim kérést.
- A `monitoring/import` és az `adform-snapshots` fájlmérete nincs eltárolva, ezért ismeretlen. Mindkettő a 60m-es feltöltési location alá kerül.
- Az MCP `asset_upload` leírása „max 10MB decoded” base64-et ígér, de az SDK legfeljebb 4 MiB-os törzset olvas (2026-11-04-i jegyzet). Ez meglévő eltérés, nem ennek a fixnek a része, külön jelzem.
- **Tesztek, megfigyelten pirosak** (`tests/integration/api/request-body-limit.test.ts`, 2026-11-23): 18-ból 14 bukik, 4 védőteszt zöld (az auth nélküli kérés 401-et kap, és a törzséből egy bájt sem olvasódik; a pontosan limitnyi törzs eljut a handlerig). A bukások ma ezt mutatják, a limit + 1 bájtos (vagy +1 MiB-os) törzzsel:
  - `render/public` 404, `auth/login` 401: mindkettő a teljes törzs beolvasása után;
  - a share-komment **létrejön** (201), a draft **létrejön** (201), az archivált audience érvényes `If-Match`-csel **visszaáll** (200);
  - a feltöltés a teljes, limit fölötti törzset beolvassa, és csak utána bukik meg a multipart-parszoláson; a template-írás 404-et ad a beolvasás után;
  - ugyanez `Content-Length`-tel és nélküle is.
- **Feltöltési memória** (helyben, Node 24.13.1, a Next `NextRequest`-jén, nem a route-runtime-ban; 50 MB-os fájl): a mai út (`formData()` az eredeti streamen) +102 MB RSS, a v3 pufferelős útja +201 MB, a kétszerese. A boxon most a két mm6-folyamat 339 és 179 MB-on fut, a pm2 küszöbe 900 és 700 MiB, available 1747 MB.
  - **Döntés (a CA javaslata szerint, a jóváhagyott ötvözeten belül):** a négy feltöltési route a **számlált streamet** kapja, nem a puffert. Ott a limit fölött a stream hibával áll le, és a wrapper 413-at ad. A négy route egyike sem tud írni parszolt űrlap nélkül; a teszt ezt is ellenőrzi (nincs `uploaded_files`-sor). A JSON- és szöveg-route-ok pufferelnek (1 MiB, illetve 5 MiB), ez elhanyagolható.
- **Még nyitott S0-ból:**
  - a Node 20.20.2-es próbák, mert helyben csak Node 24 van (letöltés kell, Robi engedélyével);
  - a valódi `next start`-os reprodukció. Ezt az S2 utánra teszem, ott egyszerre mutatja a hibát (a régi builden) és a javítást.
- **S1-review előkészítés:**
  - `nginx -T` (2026-11-23): `client_max_body_size` csak a három vhostban van (a két mm6-ban 200M, a proficióban 50M); `http`-szintű beállítás és `proxy_request_buffering` sehol nincs, tehát az alapértelmezett „on” él.
  - A telekom-diff tartalmilag megegyezik az erstéével (más a port és a tenant, és nincs `/artifacts`).
  - A diffet egy friss kontextusú reviewer nézi (2026-11-23).
- **S1-review (friss kontextusú reviewer, 2026-11-23): OK with changes.** Átvett javítások az S1 lépéseibe:
  - A `sites-enabled` vhostok symlinkek a `sites-available`-be. **A mentés és a szerkesztés a valódi fájlon** történik (`sites-available`, vagy `cp -aL`); a linkre `sed -i` vagy `mv` nem mehet. Reload után `nginx -T | grep client_max_body_size` és a hibalog; a repó snippetjét `cmp`-vel vetem össze a box példányával.
  - **Az utóellenőrzés nem írhat élesbe.** A 49,9 MB-os feltöltés **session nélkül** megy, és 401-et vár (ezzel igazolja, hogy átjutott az nginxen), nem írja a MinIO-t és a DB-t. Plusz: 2 MiB-os POST `/mcp`-re token nélkül → 401; 6 MiB-os POST `/mcp`-re → 413; 2 MiB-os PUT `/api/templates/a/b` session nélkül → 401.
  - Pontosítás: az 50 MB-os app-limit csak a `files/upload` és az `import/xlsx` route-ban van, az `adform-snapshots` és a `monitoring/import` route-nak a 60m lesz az egyetlen korlátja (az S2 adja hozzá az app-oldalit).
  - Opcionális: `error_page 413` JSON-nal, mert a `MonitoringUpload` `r.json()`-t hív. Csak 60 MiB fölött számít.
  - Meglévő, nem ennek a változásnak a hibája: az MCP `asset_upload` / `creative_upload` 10 MB-os base64-et hirdet, a transport legfeljebb 4 MiB-ot olvas.
