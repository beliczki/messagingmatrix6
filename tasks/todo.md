# MessagingMatrix v6 — active roadmap + checkpoint

**Ez a lean, aktív fájl.** A teljes történelem (Phase 0–10 logok, összes deploy- és session-checkpoint 2026-04 → 2026-11-11, minden lezárt epic-log) szó szerint megvan itt: **`tasks/todo-archive.md`** (~9100 sor). Ott semmit nem törlünk — ez a hosszútávú emlékezet.

**Kész munka:** a kész, élesben lévő munka és a lezárt vagy felülírt tervek szó szerint a **`tasks/todo-done.md`**-ben vannak (szétbontva 2026-11-23). Ha egy szakasz elkészül, egészben annak a tetejére költözik.

**Munkamenet:**
- Új session-checkpoint ennek a fájlnak az **aljára** kerül (append), nem az archívba.
- Ha az aktív rész kezd hízni a lezárt checkpointoktól, a régieket **átgörgetjük az archívba** (append oda), és itt hagyunk egy egysoros mutatót.
- Részletekért (file:line horgonyok, eredeti tervek, review-k) → `todo-archive.md`, szekció-cím vagy hozzávetőleges sor szerint hivatkozva.

**Kapcsolódó dokumentumok:**
- `REBUILD_SPEC.md` (Drive: `MessagingMatrix/mm6-docs/`, 2026-11-22 óta nincs a `docs/`-ban) — v6 design spec + multi-tenancy delta D1–D11.
- `tasks/component-inventory.md` — használatban lévő szemantikus class-nevek (új blokk-név előtt nézd meg).
- Master plan: `~/.claude/plans/you-ll-see-docs-and-snappy-charm.md`.

---

## Jelen állapot (2026-11-22)

- **Verzió: `6.132.0`**, él mindkét tenanton a Hetzner boxon: `erste.messagingmatrix.ai` (pm2 `mm6-erste`) és `telekom.messagingmatrix.ai` (pm2 `mm6-telekom`). Deploy: `DEPLOY.md`.
- Phase 0–10 + a 2026-08/09-es epicek mind leszállítva: DCO/Agentic mátrix, Creative Library rebuild, DRAFT-modell (draft = `messages` sor `audience IS NULL`), draft-variánsok, státusz-takarítás (6 státusz), monitoring periódus-tartomány + nap-grain, Drive-linkek, feed diff-alap + „semmi nem tűnik el", dashboard napi áttekintő, Channels-entitás, MCP per-user tokenek.
- **Átrendezés 2026-09-10:** minden lezárt epic-log és a 2026-09-10 előtti checkpointok szó szerint átkerültek a `todo-archive.md`-be („Archivált 2026-09-10 — todo.md átrendezés" szekció). Itt csak a nyitott munka maradt.
- **Átrendezés 2026-11-22:** a 2026-09-10 → 2026-11-11 checkpointok és a lezárt roadmap-tételek törzse szintén szó szerint az archívban („Archivált 2026-11-22 — todo.md frissítés”); a nyitott tételeik mutatója a „Session checkpointok” alatt.

**Prioritás-tierek lentebb:** 🟢 NOW = indulásra kész · 🟡 NEXT = green-light után · 🧹 TECH-ADÓSSÁG = adathigiénia és maradványok · 🔵 LATER = push-back-first / blokkolt. Minden item commit-méretű.

---

## 🟢 NOW — indulásra kész (nincs blokkoló külső input)

### ~~Telekom mm6 instance a boxra — `telekom.messagingmatrix.ai`~~ — **✅ ÉL (2026-09-12)**
Tanulmány: `docs/TELEKOM_DEMO_STUDY.md`. A tanulmány A-csomagja (infra) **leszállítva ~1,5 óra alatt**.
- [x] **T1** Backup: `/var/www/messagingmatrix-telekom` → `/var/backups/mm5-legacy/messagingmatrix-telekom-20260912` (a **v5 SQLite adat megvan**: `messaging-matrix.db` 1.1M + 4.5M WAL + a `.before-v5.1.0` backup). Mentve a régi nginx vhost és a v5 ecosystem is ugyanide.
- [x] **T2** `pm2 delete mm-server-telekom` + `pm2 save`. **A v5 `mm-server-erste` (3003) és `mm-server-proficio` (3005) FUT TOVÁBB** — külön döntés kell rájuk (lásd Nyitott döntések).
- [x] **T3** `/var/www/mm6-telekom` — lokális klón az `mm6-erste`-ből, majd `git remote` → GitHub és ff az `origin/main` tipjére: **`a12e47c` (6.90.0)**.
- [x] **T4** `.env`: `ACTIVE_CLIENT_KEY=telekom`, `PORT=6002`, **saját** `JWT_SECRET` + `MCP_BEARER_TOKEN` (nem az Erste-é), **közös** `DATABASE_URL` és MinIO bucket (a scope `client_id`-n / `telekom/...` prefixen van). `TEMPLATES_ROOT=/var/www/mm6-telekom-templates` — **a checkouton kívül**, a tanulmány R2 kockázata miatt; a repo sablonjaival feltöltve.
- [x] **T5** `npm ci` (702 csomag, 30s) + `npm run build` — hiba nélkül.
- [x] **T6** Kliens **id=9 `telekom`** + admin user (`beliczki.robert@gmail.com`) létrehozva. ⚠️ A `scripts/seed-multi.ts` **nem használható**: benne az ismert unawaited `getActiveClient()` hiba (tech-adósság szekció) — egyszeri saját scripttel ment, ami utána törölve lett.
- [x] **T7** `ecosystem.config.cjs` (`mm6-telekom`, 6002, `max_memory_restart: 700M`) + `pm2 start` + `pm2 save`.
- [x] **T8** nginx vhost átírva az Erste mintájára (`/mcp` no-buffering blokk + `client_max_body_size 200M`, proxy→6002; a v5 `/assets` alias kivezetve). Certbot cert **változatlan**, 2026-11-30-ig érvényes. `nginx -t` OK → reload.
- [x] **T9** Health publikusan: `/`→307 · `/login`→200 · `/matrix|/drafts|/creative-library|/shares|/feeds|/monitoring`→307 · `/mcp`→401 · `/api/templates`→401 · http→https 301. **Valódi login 200** (token `cid:9`, role admin), rossz jelszó 401. **Erste-regresszió: nincs** (`/` 307, `/login` 200, `/matrix` 307, `/mcp` 401).

**Megfigyelés (nem hiba, de figyelni kell):** az `mm6-erste` egyszer újraindult a build ablakában (18:57, restart 145→146) — `unstable restarts 0`, 1252ms alatt felállt, a logban csak a régi AWS-SDK node>=22 figyelmeztetés, OOM-kill nincs. Ma amúgy is 4× indult újra (14:19, 14:29, 17:16 = a 6.90.0 deploy, 18:57). **Viszont a box most két Next appot futtat 3,7G RAM-on** (erste 287M + telekom 273M), és az Erste `max_memory_restart`-ja 900M — a következő nagy buildnél érdemes a telekomot `pm2 stop`-olni.

**Worktree (2026-09-12, `TENANT_FORK_STRATEGY.md` §6):** `../mm6-telekom` = `feat/telekom-demo` ág,
közös `.git`, külön `node_modules`, saját `.env.local`-ban **beleírt** `ACTIVE_CLIENT_KEY=telekom`
(így egy `npx tsx` sem futhat véletlenül Erste-scope-ban). Indítás: `npm run dev:telekom` (6002).
Ellenőrizve: a worktree a `telekom` klienst látja (id=9, 0 audience / 0 topic / 0 MC).
**Routing szabály — a merge ezen múlik, nem a worktreen** (részletek: `docs/TELEKOM_DEMO_STUDY.md` §11):
megosztott kódban talált hiba → **egyenesen `main`** (mint a `c8432cb` empty-state fix);
Telekom-specifikus feature → `feat/telekom-*` ág, napokban él; adat és config → **sehova**, az a DB-ben él.
Migrációt **mindig `main`-ről** generálni (G2), `if (client.key === "telekom")` **tilos** (G3).

**Állapot:** a site **üres, de működik** — nincs benne audience/topic/MC, a branding default (szürke), a sablonok az Erste-ék. A tanulmány B–E csomagja (arculat, sablonok, adat, dramaturgia) jön.

### Apróság-kör (user, 2026-09-10) — M12 + M9.1 + M4.2
Tételenként külön commit, `tsc` + vitest mindegyik után. A `MultiPill`-hez csak az M12.1 nyúl. Végén egy minor bump + CHANGELOG.

### M9 — MC archive/delete edit módban: már megoldott, csak a súgószöveg hiányos (user-döntés, 2026-09-10)
Az edit-mode panel Delete gombja archivál vagy töröl (M10 dialog), tehát az MC archiválás use-case-e **megvan** — az egykori M9.1 (külön Archive gomb a `MessageEditor` headerben) **kikerül**, nem építjük.
- [ ] **M9.1** `EditModePanel.tsx:40` súgószöveg bővítése: „Add / duplicate topics and audiences; add, copy and move Messaging Cards." → vegye fel, hogy **MC delete és archive** is edit módban érhető el (a Delete gomb dialogja dönt). Copy-only, semmi logika.
- [ ] **M9.3** (szomszédos, külön commit) audience/topic Archive-akció a `DimensionEditPanel`-be — a restore route-ok + editor-szintű showArchived már élnek, csak a panel kínál ma kizárólag hard-delete-et.

### M4 — Crosshair highlight (sor+oszlop) hover + click-pin
- [x] **M4.1 (✅ KÉSZ, 6.24.0, 2026-08-25)** Él-rail crosshair, NEM state-alapú. Imperatív (`GridView.paintCrosshair` + delegált `onMouseOver`/`onMouseLeave` a `<table>`-ön, ref) → hoverkor nincs grid-újrarajzolás. `data-col-key`/`data-row-key` a 2 header-`<th>`-re + mindkét cella-`<td>`-re; a `c`+`c-1` oszlop `border-right`-ja és a `r`+`r-1` sor `border-bottom`-ja kap `--mx-cross` színt (`matrix-grid__x--edge-r`/`--edge-b`, unlayered CSS). Csak meglévő border SZÍNE vált → **0 layout-shift**, `transition: border-color 140ms` → nem villódzik. Edit módban is megy (border-color ≠ ring box-shadow). Header-hover = csak az az oszlop/sor. Korlát: legszélső bal oszlop / legfelső sor külső élét a sticky header adja (nincs `c-1`/`r-1`).
- [ ] **M4.2** Click-to-pin: kattintásra pinnel escape/újraklikkig; a chip-open klikket nem nyeli el. ⚠️ OPEN Q: pin+hover mindkettő.

---

## 🟡 NEXT — green-light után, alacsony blokk

### EPIC CA — Kreatív-attribúció: saját adatgyűjtés (AdForm API + Meta API) + Performance/Attribution nézet a Monitoringon (TERV, 2026-10-27 — jóváhagyásra vár)

**User-döntések (2026-10-27):** a projekt része; az ügynökségtől **semmit nem kérünk** — minden adatot mi húzunk
API-ból (AdForm, Meta). A régi R1–R6 (2026-09-16 felmérés) ezzel **felülírva**: R1 kiesik, R2–R5 beolvad ide.
Kísérleti design, amire a matek épül:
- **AdForm:** audience-en belül az aktív kreatívok **random rotálnak** → audience-en belül a kreatív-különbség
  **causalis** (post-view konverzióra is: az abszolút szám nem inkrementális, de a *relatív* különbség igen).
- **Meta:** ad seten belül a győztes kreatív kap mindent → ad seten belüli ad-összehasonlítás **torzított, nem
  használjuk**. Kampányon belül azonos budgetű ad setek rotálnak → az **ad set a kísérleti egység**, metrika
  per költés (konv / 1000 HUF), csak azonos targetingű ad setek között.

**A matek (v1, TS-ben, nincs Python sidecar):**
- **SRM-őr:** audience-en belül a kreatívok impresszió-aránya tényleg egyenletes-e (χ²). Ha nem, a réteg
  „nem randomizált" jelzést kap és kimarad a causalis számításból — ez véd a csendben bekapcsolt optimalizálás ellen.
- **Empirical Bayes beta-binomiális** CTR/CVR kreatívonként, rétegen (audience × hónap) belül → hihetőségi
  intervallum + P(legjobb). Minimum-minta küszöb alatt „kevés adat", nem rangsor.
- **Dimenzió-hatás:** rétegzett (Mantel–Haenszel-típusú) összevont lift a mátrix-dimenziókra (topic, variáns,
  méret, üzenetelem) — a randomizáció miatt elég, GLMM nem kell v1-hez.

**Lépések (mindegyik külön szelet, `tsc` + vitest után):**
- [ ] **CA0 (0 kód) Minta-riport.** ⚠️ **2026-10-27 módosítás (user): AdForm API most NINCS** — a user maga
      rakja össze és tölti le az AdForm-riportot, abból dolgozunk. Kell egy minta-xlsx ezekkel: nap, kampány,
      **line item** (a kísérleti réteg), Banner/Adgroups (pmmid + méret), impressions, clicks, és a konverziók
      **tracking pointonként (e2e, vhk) × post-click / post-view** bontásban. Helye: `~/GoogleDrive/Data/ERSTE HU/_riports/`.
      A régi spike-szöveg (API) alább, későbbre:
- [ ] ~~CA0-API~~ **(később) Hozzáférés + spike.** AdForm API kliens-hitelesítő (client id/secret, scope) + Meta system-user
      token (`ads_read`) + ad account id. Spike: egy valós lekérdezés mindkettőből → **lockolni**, milyen dimenziók
      jönnek (AdForm: nap × line item × banner × tracking point × post-click/post-view; Meta: ad × nap × `actions`
      attribution-ablakonként). Az AdForm-mezőneveket a spike dönti el, nem feltételezzük. Env-nevek: a
      `.env.example:42-48` már foglalja az `ADFORM_CLIENT_ID/SECRET/TOKEN_URL/API_BASE/SCOPE`-ot (kód még nem olvassa),
      ezeket használjuk; Meta-hoz új: `META_ACCESS_TOKEN`, `META_AD_ACCOUNT_ID`. Kimenet: valós minta-JSON a
      tesztekhez. Hitelesítő **csak env-ben a boxon**, soha nem fájlban/URL-ben.
- [ ] **CA1 (minor, migráció) Séma.** A mostani `monitoring` sor egyetlen `conversions` int-et tárol és nincs benne a
      kísérleti egység — ez a T2-gond mechanizmusa. Javaslat: (a) `monitoring` kap `source` (`xlsx|api`),
      `campaign_id`, `unit_id` (AdForm line item / Meta ad set), `unit_name` oszlopot, a unique kulcsba a `unit_id`;
      (b) **új `monitoring_conversions` tábla** hosszú formában: `monitoring_id`, `event` (tracking point / Meta
      action_type), `attribution` (`pc|pv|1d_click|7d_click|1d_view`…), `count`, `value`. Így új esemény/ablak nem
      igényel új oszlopot. Integrációs teszt a migrációra.
- [ ] **CA2 (minor) AdForm ingest — most az xlsx-importer bővítése** (`parseAdformReport`, `adform-report.ts:307`)
      az új riport-formára (line item + tracking point × pc/pv → `monitoring_conversions`); a régi „Creative rep"
      forma továbbra is olvasható. Az API-változat (alább) későbbre.
      ~~AdForm API ingest.~~ `src/lib/adform-api.ts` (OAuth client-credentials + stats lekérdezés) →
      ugyanaz a `parsePmmid` / `buildMessageResolver` / `resolveProduct` út, mint az xlsx-é. Upsert **nap-ablakra**
      (az ablak napjai cserélődnek, nem a teljes periódus) → ez megoldja a W3.j-6 újraimportot is. Az xlsx-feltöltő
      marad fallbacknek. Unbounded olvasás → lapozott helper.
- [ ] **CA3 (minor) Meta API ingest.** `src/lib/meta-api.ts`: Insights `level=ad`, napi bontás, `spend/impressions/
      clicks/actions` attribution-ablakonként + ad set/kampány id és budget. Kulcs: hirdetésnév-szám+variáns, üres
      `-a_` nem eldobás (volt R2), `platform=meta`. A 2026-09-16-i B-kategória (név ≠ pmmid `m_`) és a régi
      számozású ütközések (312/111/41c/129) → Ad ID-re kulcsolt override (a W3.h szabály-mintával, túléli az újrahúzást).
- [ ] **CA4 (minor) Sync-indítás — csak a Meta-hoz kell** (AdForm = meglévő feltöltő). „Sync now" a Monitoring
      jobb toolbarján (dátum-ablakkal). Cron nem (user-döntés).
- [ ] **CA4b (minor) MCP: attribúció lekérdezhető** (user, 2026-10-27). Új read-scope tool (pl. `attribution_query`:
      kliens-szűrők platform/audience/hónap/esemény → kreatív-becslések intervallummal, dimenzió-hatás, SRM/kevés-adat
      jelzés) — ugyanazt a CA5 stats libet hívja, mint a UI, nincs külön számítás. MCP settings oldal prózája
      (`McpTab.tsx`) kézzel frissítendő.
- [ ] **CA5 (minor) Stats lib.** `src/lib/attribution/` tiszta függvények: SRM, EB beta-binomiális, rétegzett lift,
      P(legjobb), Meta ad set-összehasonlítás per költés. Vitest **szimulációval ismert igazságra** (beültetett
      lift visszajön-e, SRM jelez-e torzított rotációnál, kis mintán nem rangsorol-e).
- [ ] **CA6 (minor, UI) Monitoring: Performance | Attribution nézet.** Tab-bar a Monitoring tetején (meglévő
      tab-bar minta). **Performance** = a mostani tábla + CTR/CVR/CPA + `event`/`attribution` szűrő. **Attribution** =
      kreatív forest plot intervallummal rétegenként, dimenzió-hatás panel, SRM / kevés-adat jelzések, Meta ad set
      nézet külön. Grafikonok előtt `dataviz` skill; component-inventory frissítés.
- [ ] **CA7 (patch) Takarítás.** A legacy R1–R6 jelölése lezártnak; `MessageMetricRow` kap `clicks`-et, ha a
      dashboard is CTR-t mutatna (csak ha kéri).

**Döntések (user, 2026-10-27):** (1) KPI-események az AdForm tracking pointjaiból: **e2e** = end-to-end online
igénylés, **vhk** = visszahívást kérek — külön eseményként tároljuk, a nézetben választható. (2) **DV360 bent van**:
azt is az AdForm adserver szolgálja ki, tehát az AdForm API-ból jön, egy helyen. ⚠️ A DV360-sorokon az AdForm
cost ~0 (a vásárlás a DV360-ban van) → **DV360 csak adserver-adatból** (CTR/CVR), költés-arányosítás nincs, és
nem is lesz (user megerősítette).
(3) **Kézi sync** v1-hez; cron nem.

### UI-apróságok (mátrix + editor + library)

### Monitoring maradék (Wave 3)
- ~~**W3.g** Matrix cella stat-badge~~ — **KIVEZETVE (user, 2026-09-10).** Nem kell. (Tény a jövőnek: az adat-út kész lenne — `useMessageMetrics` + `/api/monitoring/message-metrics` per-`messageId` impr/cost/conv-ot ad; csak `clicks` hiányzik a `MessageMetricRow`-ból a CTR-hez.)
- [ ] **W3.h → átkeretezve, saját szelet, NEM UI-apróság (user: „most túl nagy", 2026-09-10).** Unmatched sor → message kézi link. **A naiv megoldás némán elveszik:** a monitoring import **periódusonként töröl + újratölt** minden sort (`import/route.ts:121-135`), tehát egy kézzel beírt `monitoring.messageId` **eltűnik a következő feltöltéskor** — és a W3.j-6 (mind a 4-5 riportfájl újraimportja) nyitva áll, szóval ez biztosan bekövetkezik. Túléléshez: override-tábla a **message-kulcsra** (`mcNumber+variant+audienceKey+topicKey` vagy pmmid) + **4. resolver-szint** a `buildMessageResolver`-ben + reapply-pass. Kész minta: `resolveProduct` keyword→product szabályok + `/api/monitoring/reapply-products` — **szabály, nem soronkénti kézimunka**, és épp ezért éli túl az újraimportot. **Első lépés felméréssel:** hány unmatched sor van, ebből mennyi `family_known` vs teljes no-match, és mennyi impressziót visznek — a szám dönti el, megéri-e bármit építeni.
- Deferred: **Meta parser/resolver** — blokkolva valós Meta export sample-ig.

### Agent-oldal (MCP + provenance)

### I2 — Komment-thread mint **entitás-provenance** (DÖNTÉS LEZÁRVA)
**User-döntés:** „thread lenne a legjobb, fáj hogy nem látszik ki mikor mit" + **a cél explicit: az agenteknek kontextust adni** arról, hogy mi változott, milyen kérésre, miért, és **egyáltalán miért hívnak úgy egy topicot / audience-t / MC-t, mi van rajtuk, miért jöttek létre.**
⇒ **Ez átkeretezi a feladatot:** nem „chat-buborék UI" a fő termék, hanem **entitásonkénti provenance-napló, aminek az agent az elsődleges olvasója és társ-írója**. Az MCP olvasó/író oldal tehát nem opcionális ráadás, hanem a lényeg.
**Felmért tények:**
- Ma **egyetlen `comment` text oszlop** van (nincs szerző, idő, thread): `audiences:175`, `channels:248`, `topics:311`, `messages`, `assets:487`, `creatives:528` (`src/db/schema.ts`).
- **`share_comments` (`:704-726`) viszont már valódi thread-tároló:** `itemKey` diszkriminátor (`"matrix:{messageId}:{size}"` / `"creative:{id}"`), `authorName`, `body`, normalizált `annotation` (point/rect JSON), `createdAt`, `archivedAt`. Ma a publikus share-galériához kötve (`shareGalleryId` NOT NULL).
- **`share_comments`-ben mindössze 2 sor van** ⇒ az általánosításnak **nincs érdemi adat-migrációs kockázata**.
- Az „ember vagy agent" **ugyanaz az egy fogalom, mint az `FR-D D.1` `actor_kind`-ja** → **egyszer definiáljuk** (I1.6), és a komment ugyanazt használja.
- [ ] **I2.1 Séma:** `share_comments` általánosítása — `share_gallery_id` **nullable**, + `entity_type` / `entity_id`, + `author_kind` (`user|agent`), + `user_id` / `mcp_token_id`. A meglévő 2 sor `entity_type='share_item'`-mel back-fillelve. Migráció (`0008+`) **+ kód egy passzban** a boxon. A régi 6 `comment` oszlop **marad** (nem migrálunk adatot az első körben).
- [ ] **I2.2 Entity-réteg:** `entities/comments.ts` — `listComments(entityType, entityId)` / `addComment` / `archiveComment`. A `keywords`-minta (managed tábla ordering+archive-val) a precedens.
- [ ] **I2.3 MCP (a lényeg):** `list_comments` (read) + `comment_add` (write, `author_kind='agent'`, a hívó token azonosításával) — így az agent **olvassa a miértet és hozzá is ír**. McpTab „Comments" group + prose (a tool-lista auto-szinkron, a prózát kézzel kell).
- [ ] **I2.4 UI — EGY helyen debütál:** buborék-thread az **MC-editorban**; ember/agent avatar-jelöléssel, idővel, szerzővel. Csak ha bevált, terjed a topic/audience header-dialogra és az asset/creative detailre.
- [ ] **I2.5** Tesztek (entity + MCP + route) · component-inventory · CHANGELOG · bump.
- ✅ **LEZÁRVA (user, 2026-08-30):** a mai egy-mezős `comment` oszlopok **változatlanul maradnak** a thread mellett — az első kör semmit nem vesz el.

---

### I1.6 — `actor_kind` az audit_logon (az I1 dashboard egyetlen nyitott tétele; az I2-vel EGY migrációs passzban)
- [ ] **I1.6 (külön slice, migrációval) `actor_kind`:** `FR-D D.1` — `ui|mcp` oszlop az `audit_log`-ra + beállítás a két writer-site-on + ember/agent badge a digestben. **Migráció + kód egy passzban a boxon.** Ugyanez az oszlop-fogalom kell az I2-höz → **egyszer szülessen meg.**

---

## 🧹 TECH-ADÓSSÁG — adathigiénia és migrációs maradványok

### Scripts: unawaited `getActiveClient()` sweep (PG-cutover maradvány)
A `getActiveClient()` a SQLite→PG váltáskor lett async; a route-okat akkor javították, a `scripts/`-et nem (a tsconfig nem fedi, `tsc` nem fogja). A `seed-channel-audiences.ts` élesben elhasalt (`UNDEFINED_VALUE`, params:[undefined]) — 2026-08-13-án javítva. **9 további script ugyanígy törött:** scan-creatives, import-erste-sample, link-creative-files, reimport-media, import-erste, seed-multi, seed-perf, seed-keywords, seed-dev. Háromnál a befogadó `main()` nem is async → scriptenként kell (async-esítés + hívás). Előbb döntsd el, melyik retire-elhető (import-erste* / seed-dev SQLite-éra); a maradékra egyenkénti fix + kézi futtatás-teszt.
- [ ] Retire-vs-fix döntés scriptenként, aztán a maradék javítása egyesével.

### Legacy `reporting` tábla retire
- [ ] **Legacy `reporting` retire (LAST):** a 2 lingering olvasó (`mcp.ts:350` monitoring_status→adformStatus, `:977` matrix_status→syncedAt) átkötése `monitoring`-ra → tábla drop-migráció → import/export-xlsx + snapshot refek takarítása.

### Monitoring nap-grain — az újraimport a useré
- [ ] **W3.j-6** Újraimport a 4 (5) meglévő riportfájlból a Monitoring oldal feltöltőjén át — nem script. **Migráció + kód egy passzban a boxon** (`migrate` + `pm2 restart`), ahogy a `mcp_tokens` szeletnél is.

### DRAFT-modell utóélet (Slice 1–5 leszállítva 2026-09-04–06, log az archívban)
- [ ] **D1.4a** ⚠️ **Soft-link következmény (2026-09-04, a legacy-nyomozásból):** a `creatives`, `monitoring` és `prodlist_rows` táblák `(mc_number, mc_variant)` **soft linkkel** mutatnak az MC-re, nem FK-val. Amint a draft is `messages` sor **számmal és variánssal**, minden ilyen link **DRAFT sorra is illeszkedhet**. Konkrét eset már ma: a `MC78b`-hez tartozó 4 kreatív `(78,b)`-re illeszkedik, ami **két axison is létezik** — a DCO-sat most DRAFT-ba tesszük, a nonDCO-s marad. Döntendő: a creative↔cell match **lássa-e** a draftokat (mellette szól: így kap a draft kreatívot; ellene: a `family_known` több-találatos ág zajosabb lesz). A `monitoring` **soha** ne lásson draftot (nincs mérés draft előtt).
- [ ] **D7.2** **Invariáns-sértés a prodban:** a `321` a **nonDCO axison két topicot fog át** (`HITEL_TCU_2026Q2_fullColorSurface` + `SZK_HITEL_a_TCU_2026Q2_fullColorSurface`), miközben a szabály *„a number never spans topics WITHIN an axis"* (`messages.ts:283`). Valószínű ok: a 2026-08-17-i kézi SQL-átszámozás (`MC838a → MC321a`), ami megkerülte a `createMessage` ellenőrzéseit. Két közel-duplikált topic is keletkezett. Felmérés → egy topicra összevonás vagy külön szám; és **ez az érv a D6.1 (first-class renumber/move) mellett** — a kézi SQL épp az invariánsokat kerüli meg.

### nonDCO szám-egyediség — megfigyelés (Creative Library rebuild, 2026-08-17)
- **Nyitott / megfigyelés:** nonDCO-ban a fájlnév-szám termékenként ismétlődhet → egy nonDCO szám megjelenhet két product-topicban (külön cella/pmmid, nem ütközik; a user DCO-szabálya nem tiltja). Ha nonDCO-egyediség kell, a scriptbe within-nonDCO ütközés-feloldás kell. Video-only channel (YT) + PRG/GSN/GNW méret-map: később. Deferred: nonDCO auto-topicok üres sorként a DCO nézetben (Slice-4 topic-scoping).

### npm audit — zod és társai (vizsgálat 2026-11-04, archív „Archivált 2026-11-22” C))
- [x] **Kis fix (patch):** `npm update zod body-parser qs fast-uri ip-address`, zod `^4.6.6`. 2026-11-22-én még a sérülékeny verziók futnak (zod 4.4.1); külön task-kártya javasolva („mm6: zod és társai biztonsági patch”). **Kész:** 6.132.1 (2026-11-23), mindkét tenanton kint; a lockfile-ban zod 4.6.7. Törzs: `todo-done.md`, „2026-11-23 — Függőség-patch”.
- [ ] **Alapos fix (Robi dönt):** a JSON-végpontoknak nincs saját méretkorlátjuk (az nginx 200M-ja vonatkozik rájuk); alacsony nginx-limit a feltöltési útvonalak kivételével vagy közös, korlátos JSON-olvasó, plusz `.max()` a 18 tömbre. **Terv: a fájl alján, „2026-11-23 — Terv: kérés-törzs méretkorlát”.**

### MCP token `scope`: nincs check constraint (6.84.0 óta dokumentálva, archív A) MCP token-scope #3)
- [ ] Az ismeretlen `scope` érték `full`-ra szélesedik (`resolveBearerClient`); egy elgépelt kézi SQL teljes jogot ad. Szűkítés `read`-re + check constraint = egy migrációs szelet; a user dönt.

---

## 🔵 LATER — push-back-first / blokkolt

**Séma-migráció szabály (memory):** új oszlop/tábla `db:generate` → `0019_*.sql` (jelenleg legmagasabb `0018_jazzy_steel_serpent.sql`), és a **migráció + kód-deploy egy passzban** megy a boxon (migrate + `pm2 restart mm6-erste`), soha nem lokál `db:migrate` önmagában.

### Wave 4 — Platform expansion (Meta / DV360 / Direct Display)
**Push-back gate (W4.1):** a user Metát MM6-ból *hajt* (full audience+feed lifecycle) vagy csak *trackel* (a Wave 3 monitoring-ingesttel már megvan)? Tracking-only → az egész Wave egyetlen audience platform-tag-re esik össze.
Fő lépések (ha full-lifecycle):
- [ ] **W4.2** `audiences.platform` enum-by-convention (`adform|meta|dv360|direct_display`, default `adform`) — `schema.ts:157`; `db:generate`→`0004`; per-row backfill. `buyingPlatform` (`:170`) marad DSP/seat-label.
- [ ] **W4.3** Audiences UI: platform pill a `DimensionGrid`-be + `Platform: All|AdForm|Meta|DV360|Direct` filter.
- [ ] **W4.4** Per-platform feed-config: ma `feedStructure` egyetlen config-string + `patterns.feed` Record (`feed-export.ts`) → per-platform kulcsra; Settings → Patterns platform-tab.
- [ ] **W4.5** Feed-export route platform-aware: `platform` a `BuildOptions`-ba (`feed-export.ts:63`) + POST bodyba; `buildFeedRowSet` (`:276`) a `readFeedStructure/Patterns` hívásnál (`:287-289`) platform szerint választ. **BLOKKOLT** míg a Meta export-formát nem lockoljuk (Custom Audience CSV vs bulk Ads Manager XLSX).
- [ ] **W4.6** Feeds UI platform-diszkriminátor oszlop+filter (`FeedsView`).
- [ ] **W4.7** Direct Display: csak `platform='direct_display'` tag; vendor a `buyingPlatform`-ban (default: nincs új mező).

### Wave 5 — Share → Google Drive
**Push-back gate (W5.1):** a legolcsóbb 80% = share-view PDF-export + manuális Drive drop? Ha igen → **kill the build.** Csak konkrét kliens/agency-workflow igényre.
- [ ] **W5.1** Push-back döntés.
- [ ] **W5.2** Open Q-k lock (ha build): target folder · formátum (PDF/CSV-JSON/assets+manifest) · naming · auth (per-user Google vs MM service account) · snapshot-vs-sync · lifecycle.
- [ ] **W5.3** Destination toggle: Option 1 = mai MM (default), Option 2 = Drive (placeholder) → Option 2 narrowest-viable-first.

### FR-A/B/C/D — agent-facing tárházak
**Elv:** elsősorban az AGENTEKÉRT (vékony UI + MCP tool-felület). Mindegyik előtt 3-kérdéses push-back (tényleg MM6 vs brain/inbox? legolcsóbb 80%? build vs outcome?).
**Közös minta (grounded):** managed tábla ordering+archive-val → `keywords` pgTable (`schema.ts:725`) + `/api/keywords/*` + `KeywordsTab`. Új MCP tool → `registerTool(name,{description,inputSchema:zod-field-map},handler)`; write: `requireRate`→entity-helper→`writeAudit({userId:mcpUserId})`→`jsonResult`; batch = `db.transaction`+egy audit (`mcp.ts:1180/2122/228`). Új Settings tab → folder+komponens + `TabKey` + `TABS` + render-ág (`SettingsView.tsx:16,27-37,115-131`).
- [x] **FR-A Prodlist management** — agent-feldolgozott prodlist-sorok first-class rekordként; soronként MC vagy creative-hez köthető. Ref: `~/ERSTE Addressable AI Agent/outputs/prodlist_q3_2026`. Lépések: `prodlist_rows` tábla → `/api/prodlist/*` → MCP list/get/update/link/processed-mark → vékony lista-UI. ⚠️ OPEN Q lent.
- [x] **FR-B Documents** — Google Slides link-tárház; agent követi melyik MC-nek van tracking-slide-ja + állapota. Lépések: `documents` tábla nullable soft-link a messages-hez → `/api/documents/*` → MCP list/get/add/update/link + "mely MC-knek nincs slide" query → vékony lista-UI.
- [x] **FR-C Request-a-change** — ticket-inbox → auto-roadmap. **Default: legolcsóbb 80% = strukturált `todo.md` szekció** (ez a reorg adja az alapot), nem új tábla; `change_requests` tábla + státusz-pipeline csak valós multi-filer igényre.
- [x] **FR-D Dashboard** (meglévő oldal, legkönnyebb push-back): **D.1** `actor_kind` (`ui|mcp`, opc. `token_id`) oszlop az `audit_log`-ba (`schema.ts:113` ma csak `userId`; `0004+` migráció) + beállítás a két writer-site-on (UI entity-route + `mcp.ts` ~30 call-site) + widget-badge. **D.2** users-join a raw `row.userId` helyett (`page.tsx:123` → email/név). **D.3** utolsó-90-nap `count()` predikátum az `entityCounts()`-ba (`page.tsx:18`) tile-onként.

### MCP SDK v2 migráció (`2026-07-28` spec)
- [ ] **NEM most.** Várunk a v2 stable-re (~2026-07-28), aztán branch-en. Migrációs checklist: archív § "MCP `2026-07-28` spec compatibility" (~L1450). A `show_mc_previews` widget (OpenAI Apps SDK) a valódi app-szintű munka.

### Parallel polish — Dark-mode component sweep (WP.1–8)
- [ ] Piecemeal, **soha nem search-and-replace**; egy klaszter egyszerre, vizuális verifikáció. Sorrend: sidebar → modals → grids → matrix chrome → forms → status pills → iframe chrome → QA. Alap (shadcn-tokenek) 2026-05-07-én landolt. Archív: § "Parallel polish" (~L2593) + punch list §10 (~L1585).

---

### DRAFT-modell Slice 6 — roadmapre, most NEM építjük
- [ ] **D6.1** Mért MC mozgatása pmmid-folytonossággal: first-class művelet explicit megerősítéssel + a régi pmmid megőrzésével, hogy az ACTIVE-ból visszakattintás kerülőút (és a "feedből némán kiesik" kockázat) megszűnjön. *Megjegyzés: a normál előre-irány (PREVIEW → APPROVED → mozgatás → ACTIVE → feed-export) nem kockázatos — a feed-export ACTIVE-ra gate-el, tehát közben nem exportálódik semmi. Csak a MÁR ACTIVE sor visszakattintása az.*
- [ ] **D6.2** Share-oldali approve gomb → `status='APPROVED'` (ember vagy agent). A purpose-doksi 9.3-as hiánya; az `APPROVED` ezért marad a listában (0 sora **be nem kötöttséget** jelent, nem feleslegességet).

### I5 — Feed-részletek a 500-as limit miatt (IGÉNY RÖGZÍTVE, 2026-08-31 — user: „ezzel majd később")
**Modell-javítás (user):** a „productonként egy live feed" **hibás kérés volt** — egy termékhez több élő feed tartozhat. **Az SZK mai esete a PLATFORM szerinti kettősség**, amit a 6.34.0 már megold (`feed_exports.platform`, `findLiveExport(product, platform)`, platformonkénti verzió-vonal és Live sor). **Máskor viszont a `MAX_ROWS_PER_FEED = 500` is szétvághat egy terméket két részletre** — ez a rész elhalasztva.
- **User-döntés, ami már megvan:** a részletek **két önálló feed** (nem egy feed két fele) → külön verzió-vonal, külön élő sor, külön diff — pontosan az a forma, amit a platform-oszlop csinál. Egy jövőbeli limit-alapú vágásnak ugyanígy **saját megkülönböztetőt** kell kapnia, nem az uniót kell diffelnie.
- **Nyitva:** mi a megkülönböztető a limit-alapú vágásnál (a vágás helye önmagában nem jelent semmit), és ki dönti el a vágást (automatikus limit szerint vs kézi MC-besorolás, ami megmarad a következő exportra). A user mindkettőt későbbre tette.
- **Tény a döntéshez:** `MAX_ROWS_PER_FEED = 500` (`feed-export.ts:32`), és az SZK exportok korábban **443 / 644 / 681** sorosak voltak — tehát a limit valós kényszer, nem elméleti.

### M11 Fázis 2 — nonDCO szintetizált topic-sorok sorrendje (⚠️ ÚJ TÁROLÁSI RÉTEG — push-back-first)
A nonDCO topic-sorok a `message.topic` keywordből szintetizálódnak, nincs `orderIndex`-ük. Sorrend-mentéshez új overlay-tábla kellene (`matrix_row_order`). **3-kérdéses push-back MIELŐTT tábla születik** (tényleg kell perzisztens sorrend? legolcsóbb 80% = localStorage-order? build vs outcome?). Fázis 1 (valódi `orderIndex`) kész 6.23.0-ban — részletek az archívban.

### W3.k — nap-felbontású monitoring tartomány-lekérdezés (`?from=2026-06-15&to=2026-07-20`, „last 30 days")
Előfeltétel: W3.j-6 újraimport (fent). UI-t és dashboard-csempéket is érint, külön szelet.

---

## 📌 Deferred / pinned (nincs változás)
- Phase 11 file-ingest pipeline (Forklift/Drive → `_inbox/` + MCP error-triage toolok, post-launch).
- Sankey alt-graph a Tree view-hoz (valós igényre).
- HTML creative auto-preview image link (use-case-ek scope-olása előbb).

---

## Nyitott döntések — AJÁNLOTT DEFAULTOK (user bólint / felülír)

1. ~~**M1 `Both` vizuál**~~ — tárgytalan, az M1 kivezetve (2026-09-10).
2. **M4 pin + hover** → *default:* mindkettő — hover ideiglenes crosshair, kattintás pinnel escape/újraklikkig.
3. **W2.5 soft-link vs join-tábla** → *default:* marad a soft `(mcNumber, mcVariant)` link; join-tábla csak valós many-to-many workflow igényére.
4. **FR-A/B/C tábla vs view** → *default:* FR-C = strukturált `todo.md` szekció előbb (nincs új tábla); FR-A/B = új tábla nullable soft-linkkel a messages-hez + MCP write-tool — de csak a 3-kérdéses push-back után.

---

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
- [ ] **S4** Verify (`npm test`, `tsc`, lint), diff-review külön reviewerrel (security), deploy telekom → erste Robi go-jával, az AGENTS.md teljes „After” listájával.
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

## 2026-11-23 — Régi MM kivezetése a B boxon (TERV, Robi go-jára vár)

Kérés: a Head of Dev 2026-11-23-i üzenete; a Head of Security szerint Robi döntése „Vezessük ki”. **Robi ebben a sessionben még nem erősítette meg.** A régi MM másik repó, abba nem írok. Box-tények: infra-map, „Box B”, a `proficio.messagingmatrix.ai → mm-server-proficio` és az `mm-server-erste` sor.

### ⚠ Lelet (2026-11-23, csak olvasva): élő kulcsszivárgás
- A `mm-server-proficio` buildjében (2026-02-08) **három nyilvánosan kiszolgált JS-fájl tartalmazza a `.env` `VITE_ANTHROPIC_API_KEY` értékét** (`assets/Settings-*.js`, `assets/ai-assistant-*.js`, `assets/templates-*.js`). Mindhárom HTTP 200-zal letölthető, és a letöltött válaszban benne van a kulcs. A `VITE_` előtagú változókat a Vite a böngésző-bundle-be égeti.
- Az elmúlt 14 napban ezt a három fájlt 13, 23 és 12 alkalommal töltötték le, 8–15 különböző user agenttel. **A kulcsot kompromittáltnak kell tekinteni.**
- Ugyanez az érték az mm6 két tenantjának és a customBrainnek a `.env`-jében nincs meg. A `VITE_SUPABASE_PW`, a `JWT_SECRET` és az `MCP_BEARER_TOKEN` egyik build-fájlban sincs benne. A `/.env` és a `/.git/config` útvonal az SPA `index.html`-jét adja (ugyanaz a sha, mint a `/`-é), tehát ott nincs szivárgás.
- **A kulcs törölve:** Robi 2026-11-23-án ezt írta: „ezt már letörröltük”. Ezt én nem ellenőriztem, a kulccsal semmit nem próbáltam ki. A kiszolgálás 11:25 UTC óta leállt (lent, 1. lépés).

### Használja-e még valaki (2026-11-23, csak olvasva)
- `mm-server-erste`: nincs vhost, a portját kívülről a ufw zárja, élő kapcsolata 0, és az MM6 repó nem hivatkozik rá. Csak a boxról érhető el.
- `mm-server-proficio`: nincs saját access logja. A kérései a közös `access.log`-ba mennek, a customBrainé és a default szerveré mellé, és ez a log **14 napig** él, nem 30-ig.
  - 14 nap alatt a felülete bundle-jét 151-szer töltötték le böngésző user agenttel (124-szer 2026-11-09-én, utána naponta 1–5-ször), 18 különböző kliensről.
  - Író API-hívás nem volt, csak scanner-POST-ok, amelyek 301-et kaptak.
  - Nem néztem meg, hogy a régi frontend a saját API-ját hívja-e, vagy közvetlenül a Google-t. Ezért az API-hívások hiánya nem bizonyítja, hogy senki nem használja. Hogy a 18 kliens valódi felhasználó-e (például Proficio), azt Robi dönti el.
- Adat: mindkét app mappájában SQLite-fájlok vannak (`db/*.db`), és mindkettőnek van `.env`-je titkokkal. Rollback-pontként a helyükön maradnak.

### Lépések
**Door:** az 1. lépés visszafordítható, de kifelé látszik (a proficio domain megszűnik); a 2. lépés egyirányú.
- [x] **0.** Robi 2026-11-23: „Igen, állítsd le” (ezzel a „Vezessük ki” megerősítve). A kulcsot Robi szerint már törölték („ezt már letörröltük”, 2026-11-23).
- [x] **1. Leállítás — KÉSZ 2026-11-23 11:25 UTC** (a B box-session reboot-ablaka után, vele egyeztetve):
  - Időbélyeges mentés a boxon: a proficio vhost valódi fájlja és a pm2 dump (`…-20261123-112459`); a `sites-enabled` bejegyzés symlink maradt.
  - **Sorrend a tervtől eltérően:** előbb a vhost, utána a pm2. Így a kulcsos fájlok azonnal elérhetetlenné váltak, és 502-es pillanat sem volt.
  - A vhost `location /`-ja `return 410;`, a szöveges „megszűnt” oldal helyett, mert szöveget nem adtál. `nginx -t` ok, reload.
  - `pm2 stop mm-server-proficio mm-server-erste`, `pm2 save` (11:25:30): a mentett dumpban mindkettő `stopped`, ezért a következő reboot sem hozza vissza őket. A két régi port nem figyel.
  - Kívülről ellenőrizve: a proficio domain `/` és a három kulcsos fájl 410-et ad, az erste és a telekom `/login`-ja 200, a brain 200, az nginx error logban nincs új sor.
  - Az eredeti terv lépései:
  - `pm2 stop mm-server-proficio mm-server-erste`, majd `pm2 save`;
  - a proficio vhost a valódi fájl időbélyeges mentése után egy statikus „megszűnt” oldalt ad (a szövegét Robi adja), vagy 410-et;
  - ellenőrzés: a proficio domain a megszűnt-oldalt adja, a három kulcsos fájl nem tölthető le, az mm6 két tenantjának `/login`-ja 200, a customBrain él;
  - visszaállítás: `pm2 start mm-server-proficio mm-server-erste`, `pm2 save`, a vhost-mentés vissza, `nginx -t && systemctl reload nginx`.
- [ ] **2. Törlés** (külön go, az 1. után néhány nappal): a két app mappája (benne a SQLite-fájlokkal és a `.env`-ekkel) tömörítve a Hetzner kötetre, csak rootnak olvashatóan; titkot tartalmaz, ezért nem kerül a Drive-ra titkosítás nélkül. Utána `pm2 delete` mindkettőre, `pm2 save`, a vhost és a symlink törlése, `certbot delete --cert-name proficio.messagingmatrix.ai`. Visszaállítás csak az archívumból lehetséges.
- [ ] **3.** Az infra-map Box B sorait a gazdája (Learning) frissíti, jelzem neki.
- Ha az 1. lépés a Node-csere előtt lefut, a régi MM-et nem kell Node 24 alatt tesztelni.

## 2026-11-23 — B box: Node 20 → 24 (TERV, Robi lépésenkénti go-jára vár)

Kérés: a Head of Dev 2026-11-23-i üzenete; a Head of Security szondája (2026-11-23): a B box system Node-ja 20.20.2, EOL (2026-04-30). Végrehajtó: ez a session (a Head of Dev kijelölése, nem go). Box-tények: infra-map „Box B”. Előzmény: `~/SecAudit/tasks/node24-migration.md` (2026-09-06, az A boxra írták; azóta az A box minden appja 24.22.3-on fut, a módszer ott bevált).

**Touches:** a B box pm2-appjainak futtatókörnyezete (mm6-erste, mm6-telekom, custombrain; a régi MM a kivezetés 1. lépéséig), az mm6 build a boxon (`mm6-deploy` → `npm ci` + `npm run build`), a pm2 démon (`pm2-root.service`), és a tenantok `ecosystem.config.cjs`-e (ez a boxon a repón kívül van, git nem követi). Szemantikai modell nincs, a meaning-dokumentumok a futtatókörnyezetről nem szólnak. Szabvány: `~/.agents/standards/dependencies.md` (a futtatókörnyezet egymás mellé települ; a kockázatos app megy először).

**Megfigyelve (2026-11-23):**
- A boxon: Node 20.20.2 a NodeSource csomagból (`nodesource.list`), x86_64. A pm2 rootként fut, `pm2-root.service`. Minden app `interpreter: node` (a PATH-ból), fork módban; a tenantok ecosystem-fájljában `interpreter: "node"`, `next start -p <port>`. Build-eszközök vannak (python3, make, g++).
- Helyben: a teljes tesztcsomag (1119 teszt) Node 24.13.1-en zöld (a zod-session baseline-ja, 2026-11-23). Az MM6-at helyben eddig is Node 24-en fejlesztettük.
- Natív modulok: a sharp, a `@next/swc`, a `@unrs`, a `@rollup` és az esbuild N-API-s vagy önálló bináris, Node-főverziótól független. A playwright `>=18`, a next és a sharp `>=20.9.0`.
- **Egyetlen gond: a `better-sqlite3` 11.10.0.** A GitHub release-ben csak `node-v115` és `node-v127` linux-x64 prebuild van (Node 20 és 22), `node-v137` (Node 24) nincs. Node 24-en a `npm ci` tehát a boxon forrásból fordítana (node-gyp), ami a 4 GB-os boxon lassú és memóriaigényes. A 12.10–12.12 verziókban van `node-v137` prebuild, a 13.x-ben nincs.
  - Az app futás közben nem használja: az `src`-ben csak kommentben szerepel. Két régi script használja (`scripts/seed-perf.ts`, `scripts/backfill-to-pg.mjs`). *(Pontosítva 2026-11-23: csak a `backfill-to-pg.mjs` importálja; a `seed-perf.ts` a PG-s `src/db`-t használja.)*
  - Javaslat (Robi dönt): **(a)** `better-sqlite3` → 12.12.0, egy függőség-patch a Node-csere előtt. Vagy **(b)** a függőség és a két script törlése. Vagy **(c)** fordítás a boxon.
- A `mm6-deploy` csak lockfile-változáskor futtat `npm ci`-t (`node_modules/.mm6-lock-sha`). Node-csere után ezt kézzel kell kikényszeríteni (a stamp törlése), különben a régi ABI-jú natív modulok maradnak. *(v2: az N2/N4 nem futtat `npm ci`-t, mert a P1 után minden natív modul N-API. Az első Node 24-es telepítés és build előbb izoláltan fut (P2), élesben pedig az N8-ban, a stamp törlésével.)*

**Terv v2 (2026-11-23 23:45; a v1 Codex-Stopja után; review-kérés: `~/agent-bus/requests/20261123-2345-mm6-boxb-node24-v2.md`, benne a box-útvonalak és a parancsok).** A v1 „Sorrend” és „Lépések” része helyett ez érvényes. Az előfeltételek (kernel, régi MM, zod) megvannak, lent.

**A fő változás:** a P1 (`better-sqlite3` törlése) után a boxon minden natív modul N-API (megfigyelve, `nm -D`, 8/8), a `.next` pedig Node-verziótól független JS. Ezért az N2/N4 csak futtatókörnyezet-csere: nincs `mm6-deploy`, `npm ci`, build, stamp-törlés vagy PATH-váltás, és így PATH sem ég be a pm2 env-be. Egy közbülső, rendes `mm6-deploy` Node 20-on buildel, és a megőrzött pin miatt Node 24-en fut tovább.

**Lépések (mindegyik Robi külön go-jával; a pm2-lépések előtt szólok a B box-sessionnek):**
- [ ] **P1. 6.132.2 (Node 20), telekom → erste.** *(Push 2026-11-23: `origin/main` = `2623caa`; Robi: „Igen, push + telekom”. **Telekom kész 22:29 UTC:**
  - deploy 85 s, `npm ci` lefutott, a maint mögött 1 s alatt felállt; minimum 1256 MB elérhető memória;
  - HEAD `2623caa`, 6.132.2, a stamp egyezik, restart 1, a hibalog üres; nincs `.next-old`/`.next-build`; `/login` 200 (loopback és publikus), munkamenet nélkül 401, `/_next/image` 404; a `better-sqlite3` nincs, 8/8 natív modul N-API;
  - a share-oldal-próba kimaradt.
  - Hitelesített próba (Robi belépett a Chrome-jában, én csak olvastam): a dashboard és a mátrix betölt, minden API-hívás 200, a konzolban nincs hiba. A mátrix `mc: 0/0`-ja nem hiba: a telekom mind a 64 MC-je `DRAFT`, audience nélkül (DB-ben megnézve), a rács pedig csak az elhelyezett sorokat mutatja. A dashboard „64 MCS in 64 cells” felirata a draftokat is beszámolja; ez régi, külön apróság.
  - **Erste kész 22:39 UTC** (Robi: „Igen, mehet”): deploy 81 s, minimum 1491 MB elérhető memória; ugyanazok az ellenőrzések rendben. Hitelesített próba: MCP `matrix_status` 200 az új folyamaton (a connector az erste vhostját éri). A hibalog régi sorai az AWS SDK `NodeVersionSupportWarning`-jai (az SDK a Node 20-at már nem támogatja); Node 24-en ezeknek el kell tűnniük.
  - Rollback-másolatok a boxon tenantonként (útvonal az infra-mapben).)*
- [x] **P1 kész mindkét tenanton.**
- [x] **P2. Izolált Node 24-es próba-build — kész 22:41 UTC** (Robi: „Igen, mehet”): friss klón a tenant-mappákon kívül, Node 24.22.3 / npm 11.19.1.
  - `npm ci` 34 s, build 87 s, mindkettő exit 0; 8/8 N-API; minimum 776 MB elérhető memória; a klón és az `.env`-másolat utána törölve.
  - **Lelet:** az npm 11.19.1 figyelmeztet, hogy 5 csomag install-scriptje „not yet covered by allowScripts”: négy `esbuild`-verzió (`node install.js`) és az `unrs-resolver` (`napi-postinstall … check`). Mind fejlesztői vagy build-eszköz; a futó app (next, sharp) nincs köztük. Hogy az npm lefuttatta-e őket, a figyelmeztetésből nem derül ki. Az N8-ban ellenőrizni kell, hogy a boxon működik-e a tsx és az esbuild (a `db:migrate` is használhatja). Előtte push. Tenantonként: rollback-másolat a `node_modules`-ról és a `.next`-ről; `mm6-maint on` **a deploy előtt**, így az `npm ci`, a build és a restart is maint mögött fut (becsült kiesés 2–4 perc, éjjel); `mm6-deploy`. Ellenőrzés: a DEPLOY.md „After” listája, a `better-sqlite3` nincs a `node_modules`-ban, minden `.node` N-API, egy hitelesített olvasás. Visszaállítás: a másolatok vissza + `git reset --hard 1b3e7ec` + restart, utána revert az originen.
- [x] **N1. Node 24.22.3 egymás mellé** — **kész 2026-11-23 22:31 UTC** (Robi: „Igen, mehet”):
  - Good signature (Antoine du Hamel, EdDSA `5BE8A3F6…B168D356`), a tarball sha256-ja egyezik az aláírt sorral és a nodejs.org fájljával;
  - `node` v24.22.3, ABI 137, npm 11.19.1; nincs csoport- vagy mások által írható fájl; a system Node érintetlen (20.20.2); az útvonal az infra-mapben.
  - Az eredeti szöveg: hivatalos tarball verziózott, root-tulajdonú mappába; a GPG-aláírás (`SHASUMS256.txt.asc`) és a sha256 ellenőrzése. A pinek a verziózott útvonalra mennek, nem a `current` linkre. Visszaállítás: a mappa törlése.
- [x] **N2. telekom — kész 2026-11-23 22:47 UTC** (Robi: „Igen, mehet most”; a B box-session értesítése nélkül: „Mehet nélküle”, az MM6-session nem válaszolt):
  - **N2a** (22:44): próbafolyamat Node 24.22.3-on a telekom buildjének másolatával egy szabad localhost-porton. `/login` 200 két másodperc után („Ready in 489ms”), munkamenet nélkül 401, `/_next/image` 404, asset 200, `/api/config-public` 200, RSS 141 MB, a kimenet hibamentes. Postgres-kapcsolatok: 17 → 18 a 100-ból. Leállítva, a dist-másolat törölve.
  - **N2b** (22:45:47–55, maint 8 s): pin + delete/start. `exe` = a Node 24-es bináris, `node_version` 24.22.3; a pm2 PATH-jában nincs Node 24; `/login` 200 loopbackon és publikusan, 401, `/_next/image` 404; a hibalog üres. Hitelesített próba Robi Chrome-jában (ő lépett be, én csak olvastam): a dashboard, a Drafts és az Audiences betölt, a konzolban nincs hiba.
  - **N2c**: vissza Node 20-ra (22:46:33–42, maint 9 s): `exe` = system Node, `/login` 200, Drafts betölt. **A pm2 a `"node"`-ot a system Node-ra oldja fel**, így ez az ismeretlen lezárult. Aztán újra Node 24 (22:47:09–16, maint 7 s), `pm2 save`; a dumpban a telekom a pinnel szerepel.
  - Mellék-lelet, nem Node-függő: a Telekom-DooH draft-előnézetei `/api/templates/Telekom-DooH/[[css]]`-t kérnek, és 404-et kapnak (Node 24-en 20-szor, Node 20-on 21-szer; a `/api/render` közben 200). Be nem helyettesített template-token; külön tétel.
  - Az eredeti szöveg:
  - **N2a, próba a boxon (a staging helyett):** egy ideiglenes, második folyamat Node 24-en, pm2-n kívül, egy szabad localhost-porton: `/login` 200, munkamenet nélkül 401, `/_next/image` 404, egy asset 200, hibamentes stderr, RSS; utána leállítva.
  - **N2b, átállás:** az interpreter-pin az ecosystemben, maint mögött `pm2 delete` + `start` (csak ez olvassa újra az ecosystemet), `pm2 save`. Ellenőrzés: `/proc/<pid>/exe` és `node_version` 24.22.3, a DEPLOY.md-próbák, egy hitelesített próba (Robi böngészőjében a mátrix-oldal; vagy az MM MCP-n egy olvasás), hibalog.
  - **N2c, visszaállítási próba:** a pin vissza `"node"`-ra (`exe` = system Node, `/login` 200, a hitelesített próba), aztán újra Node 24.
- [x] **N3.** *(Robi, 2026-11-24 08:49 UTC: „now” → az N4 10 óra figyelés után ment, a 24 óra előtt.)* *(Indult 2026-11-23 22:47 UTC; N4 legkorábban 11-24 22:47, legkésőbb 11-25 22:47 UTC; N6 legkésőbb N4 + 3 nap.)* Figyelés 24–48 óráig: restart-számláló, hibalog, RSS a `max_memory_restart` alatt.
  - **Köztes riport, 2026-11-24 08:47 UTC (10 óra, csak olvasva; a folytató „B box Node 24” session):**
    - A telekom online, `exe` és `node_version` 24.22.3, a 22:47:14-es folyamat. Restart 0, instabil 0. A Postgres 16.16-ra váltást (08:10, B2) restart nélkül élte túl.
    - RSS 163 MB, a csúcs (VmHWM) 266 MB, a limit 700 MiB. A box elérhető memóriája 2306 MB.
    - Hibalog: 150 sor, mind egy szkenner-sorozatból (07:27:23–26 UTC, 50 kérés `Next-Action: x` fejléccel → „Server Reference ID did not match”, 400). Ugyanez a sorozat az erstét (Node 20) 00:27-kor érte, és a 11-15 óta rotált logokban is megvan. Nem Node-függő.
    - AWS SDK `NodeVersionSupportWarning`: a telekom logjában Node 20-on sem volt soha (11-15 óta), mert az ablakban a folyamat nem hozott létre S3-klienst; a hiánya ezért önmagában nem bizonyít. Kontrollált próba a telekom telepített SDK-jával (`@aws-sdk/client-s3` 3.1075.0, csak kliens-létrehozás, kérés nélkül): Node 20.20.2-n kiírja, Node 24.22.3-on nem. Az erstén (Node 20) ma is megjelent. A figyelmeztetés szövege szerint a 2027. január első hete után kiadott SDK-verziók Node >=22-t kérnek.
- [x] **N4. erste — kész 2026-11-24 08:51 UTC** (Robi: „now”; a B box-session előtte értesítve):
  - **N4a** (08:50): próbafolyamat Node 24.22.3-on, az erste buildjének másolatával, egy szabad localhost-porton.
    - `/login` 200 két másodperc után („Ready in 478ms”); munkamenet nélkül 401; `/_next/image` 404; asset 200; `/api/config-public` 200.
    - RSS 140 MB, a kimenet hibamentes; Postgres-kapcsolatok 10 → 11 a 100-ból.
    - Leállítva, a másolat törölve. A `/favicon.ico` 404, az élő erstén is.
  - **N4b** (08:51:14–18, maint 4 s): pin + delete/start.
    - `exe` = a Node 24-es bináris, `node_version` 24.22.3, a listener pid-je = a pm2 pid; restart 0.
    - `/login` 200 loopbackon és publikusan, 401, `/_next/image` 404; a hibalog 0 új sor.
    - Hitelesített próba: MCP `matrix_status` 200 az új folyamaton (180 audience, 92 topic, 2945 MC). Előtte egy `/mcp` 400: a connector újrakapcsolódása, Node 20-on is így volt a P1 restartja után (22:30).
    - `pm2 save` 08:51:40; a dumpban mindkét tenant a pinnel, a két régi MM `stopped`.
  - N2c nincs, a terv szerint. Az N6 határideje így 2026-11-27 08:51 UTC.
- [x] **N5. customBrain — N5.0–N5.2 kész 2026-11-24 09:12 UTC** (Robi: „Go N5.0–N5.2”; a customBrain-session és a B box-session előtte értesítve; 0.78.5-deploy nem futott, a box 0.78.4-en). **`pm2 save` 09:16:27 UTC** (Robi: „Yes, pm2 save”): a dumpban a telekom, az erste és a custombrain a Node 24-es pinnel `online`, a két régi MM `stopped`; a mentés előtti dump: a review-kérés szerinti backup-mappában, `n5-20261124-091114`.
  - **N5.0** (09:10:12): a régi unit letiltva és leállítva (`disabled`, `inactive`; addig 14 770 sikertelen újraindulás). A pm2-es custombrain pid-je és portja nem változott.
  - **N5.1** (09:10:26–52): az `agenda-sync` a cron-sor parancsával, Node 24-gyel: exit 0, 22 esemény, 4 dúsítva, 24,8 s, hibamentes napló. Csak a naptár-cache fájlt írja, a következő óránkénti futás felülírja.
  - **N5.2** (09:11:14–18, kb. 4 s kiesés): stop → a port 1 s alatt szabad (a `fuser`-nek nem maradt dolga) → delete → start Node 24-es interpreterrel, ugyanazzal a névvel, mappával, scripttel, `merge_logs`-szal.
    - A `:3000` pid-je = a pm2 pid; `exe` és `node_version` 24.22.3; restart 0; `/stats` kulcs nélkül 401, mint előtte; a hibalog 0 sor.
    - Smoke a brain MCP-n, mind 200: `brain_stats` (1171 thought), `search` (a dense ág kimenő embedding-`fetch`-csel), `spider` és `map` (gráf-újraépítés a worker szálon: 1166 csúcs, 7844 él). Az első kérés 09:11:31-kor 400, a négy hívásom előtt; valószínűleg a connector újrakapcsolódása, mint az erstén. Nem ellenőriztem.
    - **Figyelni:** a gráf-újraépítés 24,9 s (Node 20-on 17,5–21,3 s); RSS 465 MB, csúcs 710 MB (Node 20-on állandósult állapotban 182 MB, a Node 20-as csúcsot nem mértem). Egy minta, friss folyamaton, párhuzamos hívások alatt; `max_memory_restart` nincs. A box elérhető memóriája 2028 MB.
    - 09:13:48 (2,5 perccel az indulás után, nyugalomban): RSS 296 MB, pm2 szerint 289 MB, csökken. Node 20-as nyugalmi érték (a customBrain-session átiratából, 8 napos futás után): 229,7 MB. Összevethető szám a beállt folyamatról jön: újramérés az N6 előtti ellenőrzésben.
  - A 7 cron-sor az N6-ig a system Node-on fut.
  - Az eredeti szöveg (a customBrain-sessionnek előtte és utána szólok):
  - **N5.0:** a régi, hibásan újrainduló customBrain systemd unit letiltása (Robi go-jával).
  - **N5.1, cron-kanári:** az `agenda-sync` egyszer kézzel, Node 24-gyel.
  - **N5.2, szerver:** a saját szabálya szerint (stop, a port felszabadítása), majd `pm2 delete` és `pm2 start --interpreter <node24>`. Ellenőrzés: a port pid-je egyezik a pm2 pid-jével, `exe`, `/stats`. Smoke a brain MCP-n: `brain_stats`, `search` (kimenő `fetch`, undici 7), `map`/`spider` (graphology).
  - Visszaállítás: ugyanez `--interpreter node`-dal.
- [x] **N6. System Node, vezérelt ablakban:** *(Robi, 2026-11-24 11:33 UTC: „Today, now”. Az 1–4. lépés kész 11:38:29 UTC-kor; az eredmény a szakasz végén, a 6. lépés külön dobozban.)*
  - `pm2 save` + dump-mentés; a 20.20.2 .deb letöltése; NodeSource `node_24.x`; pontosan `24.22.3-1nodesource1`, különben stop; `NEEDRESTART_SUSPEND=1`.
  - Mindkét tenanton maint, customBrain stop + port szabad, `systemctl restart pm2-root` (nem `pm2 update`).
  - A démon, a logrotate és az appok `exe`-je ellenőrizve; a pinek ugyanabban az ablakban vissza `"node"`-ra (delete/start); customBrain start + port-ellenőrzés; maint off; `pm2 save`.
  - Visszaállítás állapotonként a review-kérésben. Az egymás melletti Node egy hétig tartalék.
  - Utána: a customBrain ellenőrzőlistája, a Security Signal újramérése.
  - **v2.2, az N6-review után** (friss kontextusú `box-mm` agent, 2026-11-24 09:15–09:32 UTC, csak olvasva: **OK with changes**, Stop nincs; a fő állításait 09:34-kor újramértem). A részletek és a parancsok a review-kérés végén.
    - **A fő veszély: a needrestart.** Az unattended-upgrades után magától, maint nélkül újraindítja a pm2-root-ot (ez már megtörtént a boxon). Ezért:
      - a 2–4. lépés egy ablakban fut, más apt-hívás nélkül, a reggeli unattended-sávon (06:00–07:45 UTC) kívül;
      - a (2)-es visszaállítási állapot is a vezérelt démon-ablakkal zárul;
      - az ablakban minden `pm2 save` olyan állapot, amely egy váratlan újraindulás után is elfogadható; minden megszakítás a custombrain indításával és mentéssel zárul.
    - **Új kapuk:**
      - a mentett 20.20.2 .deb sha256-ja az apt-index szerinti;
      - `apt update` figyelmeztetés nélkül, és szimulált telepítés (1 frissül, 0 új, 0 törlődik);
      - a restart után a unit aktív, NRestarts 0, a MainPID a pm2 pid-fájlja; a boxon 0 folyamat fut törölt binárisról;
      - visszaállításkor előbb `systemctl stop pm2-root`, utána `dpkg -i`;
      - a pm2-t a saját mappájában ellenőrzöm, nem az `npm ls -g`-vel;
      - a NodeSource-bináris sha256-ját a tarballéval vetem össze, és felírom;
      - **(saját)** előtte egy pm2 6.0.13-démonpróba Node 24-en, eldobható `PM2_HOME`-mal, egy dummy appal (a review ezt nem tudta ellenőrizni).
    - **Következmény:** a régi MM `better-sqlite3`-a ABI-kötött, ezért az N6 után a régi MM nem indul el; a visszaállítási pontja megszűnik. A pm2 leállítva tartja.
    - **A `/opt/node` törlése** egy hét múlva csak akkor, ha sem a pm2-dump, sem a tenantok ecosystemje nem hivatkozik rá.
    - **Robi döntése:** app-szintű Node 20-tartalék az N6 után. Vagy (a) a 20.20.2 .deb kibontva egymás mellé, egy hétre; vagy (b) kapu: a customBrain memóriája ≥24 óráig lapos. *(Mérve: 296 MB 09:13-kor, 350 MB 09:34-kor; Node 20-on nyugalomban 229,7 MB.)*
      - **Robi: (a). Kész 2026-11-24 10:08 UTC.** A NodeSource 20.20.2 .deb letöltve (a sha256 és a méret az apt-index szerinti), és kibontva egymás mellé, root-tulajdonban; nincs csoport- vagy mások által írható fájl. `node -v` 20.20.2, ABI 115, npm 10.8.2. A `node` bináris bájtra azonos a mostani system Node-dal. A .deb az N6 visszaállításához is megmarad. Útvonalak: infra-map.
    - **Utómunka, nem az N6 része, Robi döntése:** az N6 után egy kézi `apt upgrade` vagy egy libc-frissítés maint nélkül újraindítja a pm2-root-ot. Lehetőségek: needrestart-kivétel a pm2-unitokra, vagy `apt-mark hold nodejs`.
    - A reviewer egy fájlt írt a boxra (egy üres GPG-kulcstartót a root home-ban); a törlése Robi go-jára vár.
  - **Eredmény, 2026-11-24 11:34–11:39 UTC** (megfigyelve; a box-tények és a visszaállítás lépései az infra-mapben):
    - **Előtte:** nem futott deploy, apt vagy unattended-upgrade; mindkét tenant ugyanazon a commiton. Szóltam a B box-, az MM6 státusz- és a customBrain-sessionnek; a PG-session archiválva. A customBrain beállt memóriája Node 24-en 334 MB (11:34, 2 óra 23 perccel az indulás után; Node 20-on nyugalomban 229,7 MB).
    - **3e kapu, zöld:** a pm2 6.0.13-démon Node 24-en, eldobható mappában, egy dummy appal: start, jlist, save, kill, resurrect, kill, mind rc 0, az app a dumpból visszajött. Az élő démon pid-je és dumpja nem változott.
    - **1. lépés:** mentések és `pm2 save` (a dump a futó állapot). A csomagforrás `node_24.x`; az `apt update` W:/E: nélkül; a jelölt pontosan 24.22.3-1nodesource1; a szimuláció 1 frissül, 0 új, 0 törlődik.
    - **2. lépés (11:36:27–11:36:43):** telepítés `NEEDRESTART_SUSPEND=1`-gyel; a needrestart nem indított újra semmit. `node` v24.22.3, npm 11.19.1; a unit PATH-ján is ez a `node`. A NodeSource-bináris bájtra azonos a GPG-vel ellenőrzött tarballéval. A globális modulok mappái változatlanok, `pm2 -v` 6.0.13. Törölt binárisról csak a démon és a logrotate futott, ahogy várható volt.
    - **3. lépés:** maint on 11:37:26 (publikusan 503); customBrain stop, a port szabad, `pm2 save`; `systemctl restart pm2-root` 11:37:29. Utána a unit aktív, NRestarts 0, a MainPID a pid-fájlé; a démon és a logrotate Node 24.22.3-on; törölt binárisról 0 folyamat fut; a régi MM két appja `stopped`; a tenantok loopbacken `/login` 200.
    - **4. lépés:** a két ecosystem bájtra azonos a pin előtti mentéssel; delete/start, `/login` 200 két másodperc után. customBrain `--interpreter node`-dal, a port pid-je = a pm2 pid-je. Mindhárom app a system Node 24.22.3-on, restart 0. **Maint off 11:38:28: 62 s mindkét tenanton.** `pm2 save` 11:38:29: a dumpban nincs Node-pin.
    - **Hitelesített próbák:** erste: MM MCP `matrix_status`. telekom: Robi Chrome-jában a dashboard bejelentkezve betölt, adatokkal, a konzolban újratöltés után sincs hiba. customBrain a brain MCP-n: `brain_stats`, `search` (kimenő embedding), `map`. A három hibalogban 11:37 óta nincs új sor.
    - **A prediction-höz:** a viselkedés nem változott, ahogy vártam. A customBrain gráf-újraépítése Node 24-en ma 20,4–21,4 s (hat mérés a logban); a reggeli 24,9 s egyszeri volt, a Node 20-as sáv (17,5–21,3 s) felső szélén vagyunk. A memória 334–411 MB, magasabb a Node 20-as nyugalmi értéknél; figyelni.
    - **Eltérés a tervtől:** nincs. A régi MM az N6 óta nem indul (ABI-kötött modul): infra-map.
- [ ] **N6.6 utóellenőrzés:** a customBrain ellenőrzőlistája (10 perc: gmail- és backfill-napló; 1 óra: export, agenda; másnap: backup, repos), és a Security Signal újramérése (a „Node v20 EOL” sor zárható). A body-limit S2–S4 deployja nem ma (az N6 napja).
  - 10 perc, kész: a 11:40-es gmail- és backfill-futás már Node 24-en ment, hibamentesen (gmail failed=0; backfill ok=1, fail=0). A naplóban egy `fetch failed` (UND_ERR_SOCKET) a 11:20-as futásból van, még Node 20-on; azóta két futás tiszta.
  - 1 óra, kész (16:30 UTC-kor nézve): 11:37 óta 80 customBrain-cronfutás Node 24-en; az export (16:01) és az agenda (16:15) hibamentes, a gmail, a backfill és a youtube is. A customBrain 16:30-kor 114 MB, restart 0; a gráf-újraépítés 20,0–22,1 s. Hátravan: másnap a backup (03:00) és a repos (04:30), és a Security Signal.
- [x] **N7.** `engines: { node: ">=24" }` a `package.json`-ban, commit; bump: patch; a következő rendes deployjal megy ki. *(Robi, 2026-11-24: „Go N7”. Az `engines` átírva; a `package-lock.json` gyökér-`engines`-e `>=20` marad, az AGENTS.md szerint a lockfile-hoz nem nyúlok. Egy másolaton `npm ci --dry-run` ezzel az eltéréssel rc 0. A bump Robi külön döntése: „Yes, bump” → 6.132.3, CHANGELOG-sorral.)*
- [x] **N8. Az első élő `npm ci` Node 24 / npm 11 alatt: a 6.133.0 deployja, kész 2026-11-24 16:29 UTC.** *(Robi: „bumpold a 6.133-at a share soldalt és push és deploy”, az MM6 státusz-sessionen át; ebben a sessionben: „folytassuk legyen már kint”.)*
  - Tenantonként: rollback-másolat a `node_modules`-ról és a `.next`-ről (~1 GB), a stamp törlése, `mm6-maint on` a deploy előtt, `mm6-deploy`. Memória-figyelés 2 másodpercenként, 120 MB alatt a build leállítása (nem kellett).
  - **telekom** 16:24:58–16:26:26: 88 s maint, `npm ci` 32 s (700 csomag), a legkevesebb elérhető memória 1124 MB. **erste** 16:27:59–16:29:26: 87 s maint, `npm ci` 33 s, a legkevesebb 1071 MB.
  - Ellenőrzés mindkettőn:
    - HEAD `4942f28`, 6.133.0, a stamp a lockfile-é;
    - restart +1, a system Node 24.22.3;
    - `/login` 200, a share-oldal 200 (+1 nézettség), az `/api/share-galleries` munkamenet nélkül 401, az `/_next/image` 404;
    - nincs `.next-old`/`.next-build`, a hibalogban nincs új sor;
    - `better-sqlite3` nincs, a 8 `.node` mind N-API.
    - Hitelesített próba: erste MCP `matrix_status`; mindkét tenant Shares oldala Robi Chrome-jában betölt az új előnézet-oszloppal és nézetméret-választóval, a konzol hibamentes.
  - **Az allowScripts-lelet (P2) lezárva:** az npm 11.19.1 élesben is figyelmeztet az 5 nem engedélyezett install-scriptre (négy `esbuild`, `unrs-resolver`), de a tsx (v4.21.0, egy TS-fájl lefut), az esbuild (`transformSync`) és az `unrs-resolver` (betölt) működik. A build 46 Turbopack import-trace figyelmeztetése ugyanaz, mint a P2-ben.
  - Visszaállítás, ha kellene: maint on, `pm2 stop`, a két mappa vissza a másolatból, `git reset --hard 2623caa`, `pm2 start`, `/login` 200, maint off. A másolatok útvonala az infra-mapben; a 6.132.1-es másolatok (2 × 1,1 GB) még megvannak, a törlésük Robi döntése.

**Restartok:** tenantonként P1 1, N2/N4 3, N6 1, mind maint mögött; customBrain 2 (N5, N6), néhány másodperc, maint nélkül. **Adat:** a DB-ben nem változik semmi, kivéve a DEPLOY.md share-oldal-próbájának +1 nézettségét. **Staging:** az MM6-nak nincs; az N2a a helyettesítője, a telekom a kanári. Ez Robi kifejezett kivétele kell legyen (`dependencies.md`). **Body-limit:** az S2–S4 deployja N4 után jöhet, de nem az N6 napján.

**Door:** P1–N5 appokként kétirányú (pin vissza, az N2c ki is próbálja), egy-egy app a hatókör. N6 az egész box pm2-ét érinti, a mentett .deb-bel és a lépésenkénti visszaállítással visszafordítható. Kifelé semmi nem megy.

**Prediction:** az app viselkedése nem változik; helyben a 120 követett tesztfájl Node 24.13.1-en zöld. Megmutatja: az N2a/N2b próbái, az `exe`/`node_version`, a hibalog, az N3 restart-számlálója és RSS-e. Ismeretlen: a Next 16.4.5 a box 24.22.3-án; a customBrain undici 7-es `fetch`-e és a graphology (N5.2 smoke).

**v2.1 — a v2-review (CA és Codex: OK with changes, 2026-11-23 23:18–23:19) módosításai:**
- **Tiszta checkout:** a P1-commitot egy friss klónban ellenőrzöm (`npm ci`, lint, `tsc`, vitest), mert a munkafában más sessionök fájljai is vannak. A push előtt az `origin/main..main` csak docs-commitokat és az enyémet tartalmazza.
- **Próbák a maint mögött:** a maintenance gate minden proxizott kérésre 503-at ad, az MCP-re is. Ezért az oldal levétele előtt csak loopback-próbák futnak (`/login`, 401, asset); a hitelesített próba közvetlenül utána jön, és ha elbukik, azonnal visszaállítás következik. A P1-nél a `mm6-deploy` maga veszi le az oldalt, a hitelesített próba ezután jön.
- **N2a:** külön dist-másolatról fut (`.next-rehearsal`), hogy ne írjon a közös `.next/cache`-be; előtte a Postgres `max_connections` és az aktív kapcsolatok száma (a pool 10/folyamat). Utána a másolat törlődik.
- **N2c csak a telekomon;** az N4 kihagyja.
- **P2 (új), izolált eszközlánc-próba N1 után:** friss klón a boxon, a repó mappáin kívül; `npm ci` és build Node 24 / npm 11 alatt. Élő appot és `node_modules`-t nem érint. **N8 (új):** az N6 utáni első deploy előtt a stamp törlése, és teljes maint + rollback-másolat (`node_modules` és `.next`), mint a P1-ben.
- **Az N2–N6 ablakban** minden közbülső `mm6-deploy` után újra ellenőrzöm, hogy minden `.node` N-API. Az ablak határideje: az N6 legkésőbb N4 + 3 nap. Addig egy ideiglenes sor jelzi az infra-map „Box B” részében, hogy az appok pinelve vannak.
- **N6:**
  - a `pm2 save` után a dumpban a két régi MM-app és a leállított customBrain `stopped`, a resurrect után azonnal `pm2 jlist`;
  - az apt előtt és után `pm2 -v` és a globális modulok listája;
  - minden visszaállítási állapotban a csomagforrás is visszaáll, utána `apt update`;
  - a végén `exe`, listener, `stopped` régi appok, mentett állapot;
  - tenantonként egy maint-ablak, de két indulás (resurrect + unpin).
  - Az N6 előtt friss kontextusú reviewer nézi meg, security szempontból is (közös démon, nagy hatókör).
  - Az egymás melletti Node egy hét után törlődik.
- **Mellékhatások:**
  - az N5.2 `search` kimenő embedding-hívást tesz, ez a szokásos app-működés;
  - az `agenda-sync` kézi futtatása előtt megnézem, mit ír, és fut-e közben egy ütemezett példány. Amit ír, azt a Node visszaállítása nem vonja vissza, a következő futás felülírja.
- **Staging-kivétel — Robi, 2026-11-23: „Igen, kivétel”.** Staging helyett az N2a box-próba fut, a telekom a kanári.

### Végrehajtó session, előfeltételek (2026-11-23 22:05 UTC, csak olvasva a boxon)
Végrehajtó: a „B box Node 24” side-session (az MM6 státusz-session indította, Robi kérése: „kéne egy node frissítés a gépen külön sessiönben vigyél végig”).
- [x] Kernel + reboot ablak: megvolt, a box a 151-es kernelen fut, boot 11:21 UTC.
- [x] Régi MM kivezetés 1. lépés: mindkét régi app `stopped` a pm2-ben.
- [x] zod-patch: kint (6.132.1, mindkét tenant HEAD-je `1b3e7ec`). Az `origin/main` azóta csak docs-ot és a már kint lévő nginx-snippetet hozza; `src/` és `deploy/bin/` nem változott.
- **Robi döntései (2026-11-23 ~23:10):** `better-sqlite3` → (b) törlés, patch-deployként (6.132.2) Node 20-on, a csere előtt; a Node-csere megy a body-limit S2–S4 előtt (azok deployja N4 után); a „B box-session” kilétét az MM6 státusz-session mondja meg; a customBrain előbb kanáriként (pm2-pin), a cron-sorok az N6-tal.
- [ ] `better-sqlite3` (b): helyben kész (a függőség, a `@types`, a `serverExternalPackages`-bejegyzés és a `scripts/backfill-to-pg.mjs` törölve; a lockfile-ból 32 csomag ment ki, más nem változott). Commit, push, deploy telekom → erste: Robi go-jára. Pontosítás a fenti megfigyeléshez: csak a `scripts/backfill-to-pg.mjs` importálja; a `seed-perf.ts` a PG-s `src/db`-t használja, csak egy komment említi. A `next.config.ts` `serverExternalPackages`-ében is szerepel. A 12.10.1–12.12.0-ban van Node 24-es (node-v137) linux-x64 prebuild, a 13.x-ben nincs (GitHub releases, 2026-11-23).
- [x] Body-limit S2–S4: még nincs megírva (S1 és S1b kint). Robi: a Node-csere megy előbb, az S2–S4 deployja N4 után.
- Megfigyelve: a box 24.x legfrissebb kiadása a 24.22.3 (2026-11-10, security; npm 11.19.1, ABI 137); ez fut az A, C és D boxon is. A v26 2026-10-28 óta Active LTS.
- Mellék-lelet, nem ennek a tervnek a része: a boxon van egy engedélyezett, régi customBrain systemd unit, amely boot óta 5 másodpercenként sikertelenül újraindul (hiányzó env-fájl; Node-ot nem indít, a portot nem fogja). A CA szerint az N5 előtt le kell tiltani (N5.0).
- Helyben a (b) után: `tsc` 0 hiba; eslint 0 hiba, 146 figyelmeztetés, mint a baseline (a `.claude/worktrees/` nélkül; azokkal 438, a háromszorosa); vitest: a 120 követett tesztfájl zöld. A 14 bukás egy másik session nem követett S0-tesztfájljából jön (`request-body-limit.test.ts`).
- **Planning review v1** (`~/agent-bus/requests/20261123-2307-mm6-boxb-node24.md`): CA **OK with changes**, Codex **Stop**. A Codex kifogásai:
  - az `mm6-deploy` `npm ci`-je az élő app alatt, maint nélkül fut;
  - az N6 `pm2 update`-je mindent egyszerre indít újra, a customBrain port-szabálya nélkül;
  - az N6 visszaállítása nem teljes, és a csomagverzió nincs rögzítve;
  - staging nincs, és a `/login` önmagában kevés;
  - a todo és a kérés ellentmond egymásnak.
  - → Terv v2 (fent).
- **Planning review v2:** `~/agent-bus/requests/20261123-2345-mm6-boxb-node24-v2.md`: CA **OK with changes**, Codex **OK with changes**, Stop nincs. A módosítások a fenti v2.1-ben.

### Mellékes tételek (külön, nem ebbe a cserébe)
- [x] **postgres:16 konténer (16.14):** a többi boxon 16.15–16.16 fut. A minor-frissítés image-csere, adatmigráció nélkül, de a közös DB mindkét tenantot és a többi appot érinti. Előtte `pg_dump`; az infra-map szerint az image-ek `:latest`-en vannak, és véletlenül nem pullolunk. Hogy van-e újabb `postgres:16` image, azt nem néztem meg. → **Kész: 2026-11-24 08:10 UTC óta 16.16** (lent, „B box: Postgres 16.14 → 16.16”).
- [ ] **supabase studio (Next 16.2.6):** csak a 127.0.0.1-en érhető el, ezért alacsony prioritás. Frissítése image-pull a studióra.

## 2026-11-23 — AGENTS.md méretkapu pre-commit hookban (TERV, Robi go-jára vár)

Kérés: a Learning session üzenete, Robi szavával („Igen, szólj nekik”). A Codex a projekt `AGENTS.md`-jét csak 32 768 bájtig olvassa, a többit szó nélkül levágja. Minta: `~/bizi/.githooks/pre-commit` (`2b39634`, csak olvastam).

**Megfigyelve (2026-11-23):**
- Az `AGENTS.md` most 9 894 bájt, jóval a bizi 26 000 bájtos küszöbe alatt.
- A `core.hooksPath` itt a klón saját `.git/config`-jában van beállítva, abszolút úton a `.git/hooks`-ra. Ez az alapértelmezett hely, és csak `*.sample` fájlok vannak benne, tehát ma egyetlen hook sem fut.
- Ki állította be: nem tudom. A projekt egyik Claude-átiratában sem szerepel (grep a session-átiratokon), és a többi repóban (customBrain, confAi2, HINT-map, nexus, brandBrain) nincs beállítva. Mivel az alapértelmezett helyre mutat, az átírással semmi nem vész el.
- A `core.hooksPath` a közös configban van, ezért a worktree-kre is hat. A relatív `.githooks` worktree-nként oldódik fel. Ahol még nincs `.githooks` (például a zod-session ága a merge előtt), ott ugyanúgy nem fut hook, mint ma.

**Touches:** repó-tooling (`.githooks/pre-commit`, új), ennek a klónnak a git configja, és egy sor az `AGENTS.md` „Workflow notes” részében. Az app futását nem érinti, szemantikai modell nincs.

**Door:** kétirányú. A commit `git revert`-tel visszavonható; a config visszaállítása: `git config core.hooksPath /Users/robertbeliczki/messagingmatrix6/.git/hooks`.

**Prediction:** ha az `AGENTS.md` a commitban van és 26 000 bájt fölött van, a commit elutasul; ha alatta, átmegy; ha nincs a commitban, a hook semmit nem csinál. A hook a stage-elt változatot méri (`git show :AGENTS.md`), így egy pathspec-es commit is átmegy rajta. Próba egy eldobható worktree-ben, a bizi mintájára: túlméret → elutasítva; normál és `AGENTS.md` nélküli commit → átmegy.

**Szeletek:**
- [ ] **H1** `.githooks/pre-commit` a bizi mintájára (POSIX sh, futtatható). A hibaüzenet a Codex 32 768 bájtos határát nevezi meg; „Méret” sor nincs az `AGENTS.md` tetején, ezért arra nem hivatkozik.
- [ ] **H2** Egy sor az `AGENTS.md` „Workflow notes”-ába: „Once per clone: `git config core.hooksPath .githooks` (the AGENTS.md size gate)”. Enélkül egy új klónban a kapu csendben hiányzik.
- [ ] **H3** `git config core.hooksPath .githooks` ezen a Macen, és a három próba egy eldobható worktree-ben.
- [ ] **H4** Commit: `.githooks/pre-commit`, `AGENTS.md`, és a `tasks/todo.md`-ből **csak ennek a szakasznak** a hunkjai. A ma írt többi todo-szakasz (a régi MM-é a kulcsszivárgással együtt) addig ne kerüljön a nyilvános repóba, amíg a kulcs nincs visszavonva és a fájlok nincsenek offline. Push Robi go-jára. Bump nincs, mert ez tooling.

### Állapot, 2026-11-23 délután
- **A zod-patch kint van:** 6.132.1 (`13386ba`), az origin/main-en, mindkét tenanton deployolva (erste 10:58 UTC; Robi go-ja a zod-sessionben). Ezzel a body-limit S3-ja (`.max()` a javított zodon) nem vár tovább; a „0 elem-hívás” tesztet a merge-elt lockfile-on futtatom.
- Ez a checkout 4 committal az origin/main mögött van, és itt nem commitolt todo-szakaszok vannak. A következő commit előtt pullolok, és a todo.md végét kézzel fésülöm össze.

## 2026-11-23 — mc-export 11.xlsx: képleírás az 1080x1080-as kreatívokra (LEFUTOTT 21:14 UTC; nyitott: Robi Sheets-ellenőrzése)

Kérés: a `local_2a015641` session átadó jegyzete (`mc-export-11-handover-2026-11-23.md`), Robi: „csak jóváhagyás után írj a DB-be vagy a táblába”. A kör (163 vagy 434) nyitott.

**Megfigyelve (2026-11-23 16:30 UTC, élő DB + a Drive-on lévő xlsx, ami 11:59 óta nem változott):**
- 579 aktív Erste kreatív 1080x1080 (`file_dimensions` és fájlnév egyezik). 145 olvasott (118 `kepleltar-v1`, 27 `kepleltar-video-v1`), **434 olvasatlan**: 431 kép (275 png, 156 jpg), 3 mp4; 145 MC, 258 (MC, betű) design. Mind a 434 sha256-ja különböző, tehát duplikátum-szűréssel nem spórolunk.
- A táblában a 434-ből **163 látszik** Robi szűrőjével (mind kép, 30 MC, 63 design); 268 kép + 3 videó rejtett sorban van.
- `export-creatives-for-reading.ts --missing` méretszűrő nélkül **2794** fájlt írna ki (minden méret). Kell egy `--dims` szűrő.
- A meglévő olvasatok mintája: a szöveg soronként, „ERSTE”-vel kezdve, a THM pontosan; a leírás magyar, legfeljebb 3 mondat (átlag 107 / 196 karakter). Az eredeti olvasó-promptot nem találtam (repo, mappák), a mintákból rakom össze.
- Az `image_read_model`-t csak a `gen-mc-export.ts` olvassa (az xlsx V oszlopa), logika nem épül rá.
- Táblaoszlopok: S `image_text`, T `image_description`, U `image_read_at`, V `image_read_model`, W `updated_at`. Az import a DB-ben az `updated_at`-et is átírja, ezért a W-t is frissíteni kell, különben a tábla és a DB eltér.
- Képköltség, mérve ebben a sessionben (`get_usage` különbség): egy 1080x1080 kép ≈ 1,6–1,7 ezer input token.

**Touches:** `creatives.image_text / image_description / image_read_at / image_read_model / updated_at` (élő DB, Erste), a `scripts/export-creatives-for-reading.ts` (új `--dims` kapcsoló), és az ERSTE mappában lévő `mc-export 11.xlsx` „Creative export” füle (S–W oszlop). Szemantikai modell nincs. A REBUILD_SPEC ezt a mezőt nem tárgyalja (nem kerestem benne célzottan).

**Door:**
- DB: egyirányú (éles adat), de kis sugarú és visszaállítható: csak `image_text IS NULL` sorok kapnak értéket, az audit őrzi az előtte-értéket (null). Rollback: `UPDATE creatives SET image_text=NULL, image_description=NULL, image_read_at=NULL, image_read_model=NULL WHERE id IN (<a kör id-listája>) AND image_read_at >= '<futás kezdete>';`
- Tábla: a Drive megőrzi az előző revíziót, és helyi másolat is lesz róla. Közösen használt ügyfélfájl, ezért ezt a lépést egy friss kontextusú reviewer is megnézi.

**Prediction:** a kör minden sorában az S–V kitöltve, a W megegyezik a DB-vel; minden más cella, a szűrő, a rejtett sorok és a Q-képletek bájtra/értékre változatlanok. Az import száraz futása `írva: N, nincs találat: 0, többértelmű: 0`. Ismeretlen: mennyi plan-keretet eszik (ezt a pilot méri), és hogy a Sonnet-olvasó hozza-e a THM-pontosságot (ezt a pilot vak próbája méri).

**Seam:** az `import-image-readings.ts` (a leltár-xlsx → DB), és az xlsx cellái a csere előtt/után összevetve.

**Fordulat (Robi, 2026-11-23 17:20): az olvasást a Codex végzi, 3 csomagban, csomagonként egy xlsx és a letöltött képek egy mappában.** Ez a Codex saját munkamappája, a repón és az élesen kívül (globális szabály: Robi közvetlen kérésére a Codex ott végrehajthat). A DB-be és a táblába továbbra is Claude ír, Robi go-jára. Az alábbi Sonnet-becslés ezzel elavult, csak összevetésnek marad.

**Codex-csomagok** (`~/ERSTE Addressable AI Agent/problematic creatives/round4-1080-codex/`): `csomag-1/-2/-3` = 144 / 144 / 143 kép (48 / 49 / 48 MC, egy MC egy csomagban; a látható 163-ból 71 / 37 / 55). Mappánként `kepek/`, `kepleltar.xlsx` (a régi 4 oszlop, útvonal `kepek/idNNNN__…`) és `OLVASD-EL.md` (a szabályok a 36 meglévő 1080x1080 olvasatból). A 3 mp4-et a `view_image` nem nyitja: a záró kockájuk a `round4-1080-video/`-ban, azokat Claude olvassa (`kepleltar-video-v1`).

**Pilot (megfigyelve, Codex 0.171, gpt-6-astra, xhigh):**
- 1. pilot, 10 kép (5 vak, már olvasott + 5 új): 313 s, 95 898 Codex-token. Minden THM és összeg karakterre egyezett, de a sorrend a képi helyet követte (a kör a logó elé került; az én „fentről lefelé” szabályom hibája), a telefon- és kártyaképernyőt szinte teljesen átírta, és egyszer „Személyi kölcsön”-t írt a képen álló „Személyi Kölcsön” helyett (a képen ellenőriztem).
- Az `OLVASD-EL.md` javítva: kötött sorrend (logó → főszöveg → THM → kör → gomb → lábjegyzet → tárgyszöveg), tárgyról csak cím-szintű szöveg, a fotó véletlen feliratai nem kellenek, a nagybetűre külön figyelmeztetés.
- 2. pilot, 7 kép (ugyanaz az 5 vak + a 2 `[olvashatatlan]`-os): 208 s, 70 228 token. **Az 5 vakból 5 helyes.** Az egy kiírt eltérés a régi olvasaté: az id13803-nál a `kepleltar-v1` egy sorba írta, hogy „ERSTE | VISA” (szó szerinti függőleges vonallal).
- Extrapoláció: ~30 s és ~10 ezer Codex-token képenként, csomagonként ~72 perc és ~1,45 M token, a három együtt ~4,3 M; párhuzamosan ~75 perc. Hogy ez a Codex-keret mekkora része, nem tudom.

**Token-becslés — elavult (olvasás Sonnet-subagentekkel, 40 kép/agent, 8 kép/kör; a kimenet ~150–300 token/olvasat, becslés):**
| kör | agent | egyedi input | összes feldolgozott input (cache-elt újraolvasással) | output |
|---|---|---|---|---|
| pilot | 1 | ~40 ezer | ~0,1 M | ~5 ezer |
| 163 | 4–5 | ~0,3 M | ~1,0 M | ~40 ezer |
| 434 | 11 + 3 videó | ~0,8 M | ~2,7 M | ~110 ezer |
Ehhez jön ennek a sessionnek a saját költsége: ~150 ezres kontextus, minden körömben újraküldve (cache). Ezért kevés kört csinálok (az agentek egyszerre indulnak, rövid riporttal). Hogy ez a plan-keret hány százaléka, nem tudom; a pilot előtt/után leolvasom (16:30-kor: 5 órás 22%, heti 50%).

**Szeletek:**
- [x] **K1** `--dims` kapcsoló az `export-creatives-for-reading.ts`-be (nincs commitolva). Export: `round4-1080/` 434 fájl (431 kép + 3 mp4); videókockák: `round4-1080-video/` (11 záró kártya, 4 kontaktlap; ebből a 18203, 18205, 18300 kell).
- [x] **K2 Pilot** — Codexszel, két körben, lásd fent. Az 5 vakból 5 helyes.
- [x] **K3** **Robi go** → a három csomag párhuzamosan: `codex exec -s workspace-write --skip-git-repo-check -C <csomag> "Olvasd el az OLVASD-EL.md fájlt…"`. Claude utána ellenőrzi: minden sor kitöltve, az A/B oszlop és a sorszám változatlan, nincs `[olvashatatlan]` a THM-ben, szúrópróba MC-nként. A 3 videót Claude olvassa.
  - **Lefutott (Robi go: „Igen, indítsd”), 16:46–17:04 UTC:** 144 / 144 / 143 sor kitöltve, csomagonként ~16 perc és ~283–316 ezer Codex-token (képenként ~7 s, a pilot negyede). A fejléc, az A/B oszlop és a sorrend változatlan.
  - Szúrópróba a képen (Claude): 4 véletlen kép szövege karakterre helyes. **A THM viszont egy helyen hibás:** az id17164 képén `THM: 0,74 – 8,92%` áll, a Codex `9,02%`-ot írt. Mind az 5 `n4` munkáshitel-fájl `9,02`-t kapott; a fájlnevük `8_98`-at mond (elavult szelet), a kép 8,92-t.
  - **Valódi elírás az ügyfélkreatívon:** az id16188 (befektetés, „Vedd kézbe a befektetéseid”) képén „piacokegy helyen” áll; a Codex betűhíven átírta. Az id16188 telefonsorát (`[olvashatatlan]`) kivettem.
  - A 3 videó olvasata kész (`round4-1080-video/kepleltar-video.xlsx`), a száraz import: `írva: 3`.
- [x] **K3b** Független számellenőrzés: második Codex-menet `SZAMOK.md` szerint, csak a számok, nagyítva, a `kepleltar.xlsx` megnyitása nélkül → `szamok.csv` (5–8 perc és ~150–180 ezer token csomagonként; az xlsx-ekhez nem nyúlt). A számjegyek 431-ből 423-nál egyeztek. A 8 eltérést Claude a képen döntötte el:
  - 5× az első menet tévedett: `n4` munkáshitel, `9,02%` → `8,92%` (17164, 17176, 17192, 17204, 17218);
  - 1× az első menet egy kivágott részletet írt le (15168: hiányzott a logó, a THM és a gomb, a leírás „üres” felső és alsó részt mondott) → átírva;
  - 2× az első menetnek volt igaza (16894, 16895: a szám az ikonon is szerepel).
  - Ezen felül javítva: 16891 és 17247 (hiányzó `ERSTE`), 15143 („Sharpie” → „Nincs szöveg a képen.”), 16188 (az `[olvashatatlan]` telefonsor törölve). Napló: `round4-1080-codex/claude-javitasok.tsv` (a 16188 előtte készült, nincs benne).
  - Ami nem számot érint (kihagyott gomb, logó), azt a számellenőrzés nem fogja meg. Ehhez a „nem ERSTE-vel kezdődik” jelzés és 4 véletlen szúrópróba maradt (4/4 helyes).
- [x] **K4** Száraz futás: csomag-1/2/3 `írva: 144 / 144 / 143`, videó `írva: 3`; nincs találat 0, többértelmű 0. **Éles import (Robi: „Igen, mehet”), kezdés 2026-11-23 17:15:47 UTC:** 434 írva, 434 audit-sor; mind az 579 db 1080x1080-nak van olvasata (549 `kepleltar-v1`, 30 `kepleltar-video-v1`). Rollback: `round4-1080-codex/import-id-lista.txt` + `import-start-utc.txt`.
- [x] **K4b Méret-testvérek** (Robi, import közben: „az azonos nevűek, csak méretben különbözőek kitölthetők ez alapján, mert csak méretmutációk; esetleg egy plusz CTA-ban különböznek”). Kulcs: a fájlnév a WxH nélkül, a kiterjesztéssel együtt. A 687 már saját olvasattal bíró testvérből 283 karakterre azonos a 1080-assal, 391 csak egy plusz sorban tér el (szinte mindig `Érdekel`), 13 más szövegű, THM-eltérés 0. **2059 testvér kitöltve** (2053 kép `kepleltar-v1-1080`, 6 videó `kepleltar-video-v1-1080`), kezdés 17:18:15 UTC, 2059 audit-sor. A leírás képi elrendezése a többi méreten eltérhet; ezt a címke jelzi. Rollback: `round4-1080-meret-testverek/import-id-lista.txt` + `import-start-utc.txt`. Az Erste 3844 aktív kreatívjából most 3530-nak van olvasata, 314-nek nincs (nincs 1080-as testvérük).
- [x] **K4 (eredeti terv; lefutott, lásd fent)** `import-image-readings.ts <csomag>/kepleltar.xlsx --model kepleltar-v1 --dry` mindhárom csomagra (a videókra `--model kepleltar-video-v1`) → `nincs találat: 0, többértelmű: 0`. **Robi go** → éles import, id-lista mentve a rollbackhez.
- [x] **K5 (lecserélve 2026-11-23 21:14 UTC)** 2493 sor (434 + 2059) S–W-je a DB-ből, `patch_sheet.py` (scratchpad). Megfigyelve: csak a célsorok S–W cellái változtak, a többi zip-tag bájtra azonos, a sor-attribútumok (rejtett, magasság) és a 2054 képlet azonos, a sheetData-n kívüli rész azonos, 2493/2493 célsor egyezik a DB-vel, Excel javítás nélkül nyitja („mc-export 11.xlsx”, 2 lap). Drive: modifiedTime 2026-11-23T10:59:55Z, 496 889 bájt, md5 `cf852335…` = az alap. **Friss reviewer: OK with changes.** A fájlban hibát nem talált: expat-parse tiszta, `unzip -t` tiszta, 2493 sor × 5 cella változott, minden más bájtra azonos, 0 vezérlőkarakter, a W stílusa (quotePrefix) megmaradt. Jelzett, de itt nem tüzelő hibák a `patch_sheet.py`-ban: megosztott-stringes A-cella, önzáró `<row/>`, olyan `<c>`, ahol nem az `r=` az első attribútum. Kozmetikai: a `sharedStrings` `count` elavult (az Excel így is javítás nélkül nyitja), a `sortState` (W szerint) nem egyezik a sorrenddel (ez már előtte is így volt). Nem ellenőrzött: hogyan kezeli a Google Sheets az `inlineStr`-t és a Google `roundtripDataChecksum`-ot. Ezt a csere után Sheetsben kell megnézni. Az ellenőrzőm képlet-számolása a `<filter>` tagot is számolta; újraszámolva 398 → 398 valódi képlet-tag.
  - **Újraellenőrizve 2026-11-23 21:10 UTC** (a kontextus törlése után): a Drive-fájl md5-je még mindig az alapé (`cf852335…`); a `verify_patch.py` újrafuttatva: 2493/2493 célsor = DB, nem várt eltérés 0. A tábla 10:59:55-ös alapja óta a célsorokon kívül csak a 18198–18200 változott (az archiválás, 11:52 UTC), és ezek már nincsenek a táblában. Az Erste-kreatívok utolsó változása 17:21:30 UTC.
  - A javított másolat, az alap és a két szkript a `/tmp`-ből kimentve: `round4-1080-codex/tabla-csere/` (`mc-export 11.javitott.xlsx`, md5 `ec41f5a8…`; `mc-export 11.alap.xlsx`, md5 `cf852335…`).
  - **Csere (Robi: „Igen, mehet”), 21:14:33 UTC:** közvetlenül előtte a Drive-fájl md5-je az alapé volt, a `viewedByMeTime` 10:59:55 (azóta senki nem nyitotta meg), az Erste-kreatívok utolsó változása 17:21:30. Helyben felülírva a mounton (`cat >`, nem `mv`), az rclone 10 s alatt feltöltötte.
  - **Megfigyelve utána:** ugyanaz a fájl-id (`1SJUW9Sh…`), 621 651 bájt, modifiedTime 21:14:33.623Z, a Drive-szerver md5-je `ec41f5a8…` = a javított másolat. A Drive-ról közvetlenül (`rclone cat`, a mount-cache nélkül) letöltött fájl bájtra azonos a javítottal, `unzip -t` tiszta, a `verify_patch.py` az alaphoz képest: nem várt eltérés 0, a sor-attribútumok és a 2054 képlet azonos, 2493/2493 célsor = DB.
  - **Rollback:** a Drive megőrizte az előző revíziót (11:00:32 UTC, `0B6MahnrpfUMVV2Rh…`, nincs kitűzve, tehát a Drive 30 nap után törölheti), és ott van a helyi alap (`tabla-csere/mc-export 11.alap.xlsx`). Visszaállítás: `cat alap > mount`, ugyanígy.
  - **Nem ellenőrzött:** hogy a Google Sheets jól mutatja-e az `inlineStr` cellákat és megtartja-e a szűrőt (308 látható sor). Ez Robi ellenőrzése Sheetsben.
  - **Megfigyelve 21:21 UTC:** Robi Sheets-megnyitása újramentette a fájlt (ugyanaz az id, 547 656 bájt, md5 `3b167aee…`, új revízió). openpyxl-lel az élesen lévő javítotthoz képest: mindkét lapon 0 értékeltérés, a rejtett sorok (3536, tehát 308 látható) és a szűrő azonos. A Sheets az `inlineStr` cellákat shared stringgé alakította. Tanulság: a Sheets megnyitáskor is írhat, ezért csere közben a fájlnak zárva kell lennie.
- [x] **K5 (eredeti terv; lefutott, lásd fent)** Táblába írás XML-szerkesztéssel: a `sheet2.xml`-ben csak a kör sorainak S–W celláit írom (inline string, a szomszéd sorok stílusával), a W-t a DB-ből. Ellenőrzés: openpyxl-diff az eredetihez (csak a várt cellák változtak), szűrő, rejtett sorok és Q-képletek változatlanok, Excelben javítás nélkül nyílik. Friss reviewer. **Robi go** (és zárja be a fájlt a böngészőben) → csere az rclone mounton ugyanazon a fájl-id-n; Drive `modifiedTime` + újraletöltés + diff.
- [x] **K6** Review-szakasz ide, az átadó jegyzet frissítése. Bump nincs (a szkript tooling, az adat nem kód).

**Eldöntve (Robi):** a kör 434 + 2059 méret-testvér; az xlsx-írás XML-szerkesztéssel; a címke `kepleltar-v1` (a testvéreken `kepleltar-v1-1080`). **Nyitott:** Robi Sheets-ellenőrzése (S–W, szűrő); a `--dims` kapcsoló nincs commitolva.

**Review (2026-11-23):**
- *A jóslat bevált:* a kör minden sorában kitöltött az S–V, a W = DB, minden más cella, a szűrő, a rejtett sorok és a képletek változatlanok; a száraz importok `nincs találat: 0, többértelmű: 0`. A kör menet közben nőtt Robi döntésére (+2059 testvér).
- *Ami nem jött be:* a pilot vak próbája (5/5 helyes) nem fedte le az `n4` munkáshitel-családot, ahol a Codex első menete mind az 5 fájlon hibás THM-et írt (9,02% a képen álló 8,92% helyett). A független számellenőrzés (K3b) mind az ötöt megfogta, és egy kivágott részletet is (15168).
- *Ismeretlenek:* a Sonnet-olvasó nem kellett (Codex olvasott); a Codex-költség: a 3 csomag ~0,9 M token, a számellenőrzés ~0,5 M token.
- *Lecke (javaslat, Robi dönt):* a független, csak-szám második menet legyen minden olvasási kör kötelező lépése. Önműködő ellenőrzésként: az `import-image-readings.ts` egy `--szamok <csv>` kapcsolóval megtagadhatná az importot, ha a `image_text` THM-je és a második menet száma eltér. Ha ez túl sok, akkor egy sor az olvasási kör leírásába (`OLVASD-EL.md`-minta).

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

## 2026-11-23 — mc-export tábla-csere szkript a repóba (KÉSZ; Robi: „Igen, emeld be a repóba teszttel”)

A ma használt két scratchpad-szkript (`patch_sheet.py`, `verify_patch.py`, most `round4-1080-codex/tabla-csere/`) TS-ben, a repóban, teszttel. Az adat nem megy át tokenen: helyi XML-szerkesztés, ellenőrzés a DB ellen, csere fájlművelettel.

**Touches:** új `src/lib/xlsx-sheet-patch.ts` (cellaolvasó + cellaíró egy xlsx lapján, jszip, a többi zip-tag és minden más sor bájtra változatlan), új `scripts/patch-mc-export.ts` (CLI), új `tests/unit/xlsx-sheet-patch.test.ts`. A `gen-mc-export.ts`-hez nem nyúlok; az oszlopokat a fejléc neve alapján keresem (`creative_id`, `image_text` … `updated_at`), nem betűjel alapján. Szemantikai modell nincs, a REBUILD_SPEC ezt a táblát nem tárgyalja.

**Door:** a kód kétirányú (új fájlok, az app nem importálja). Maga a csere (`--in-place`) ügyfélfájlt ír felül: alkalmanként Robi go-ja kell hozzá, ahogy ma.

**A reviewer három jelzése, amit javítok** (ma nem tüzeltek):
- megosztott-stringes kulcscella (A): a python csak `<v>`-t olvasott, a sharedStrings-t nem;
- önzáró `<row …/>`: a python sor-regexe a következő sor `</row>`-jáig nyelt volna;
- `<c>`, ahol nem az `r=` az első attribútum: a python kihagyta, és a sor újraépítésekor elveszett volna.

**Mechanizmus-ellenőrzés (új):** a W (`updated_at`) írása azt állítja, hogy a sor a DB-vel egyezik. Ezért a célsorok többi, a `creatives`-ből jövő oszlopát (a `matrix_status` és a `link` kivételével) a szkript összeveti a DB-vel, és eltérésnél nem ír. A nem célsoroknál csak jelez: a W eltér a DB-től, archivált, vagy hiányzik a táblából.

**Prediction:** a mai alapon és a mai id-listákkal futtatva a TS-kimenet `sheet2.xml`-je bájtra egyezik a python-kimenetével (`tabla-csere/mc-export 11.javitott.xlsx`), mert a célcellák már léteztek, és a stílusukat megtartom. A célsorok többi oszlopa egyezik a DB-vel. Ismeretlen: hogy a számcellák formája (pl. `101` vs `101.0`) egyezik-e a DB-értékkel, ezt a futás mutatja.

**Seam:** `patchSheetCells(buf, { sheet, keyHeader, updates })` és `readSheet(buf, sheet)`. Unit-teszt kézzel írt XML-ből épített mini-xlsx-en, a várt értékek a tesztben literálok.

**Szeletek:**
- [x] **T1** Unit-teszt (előbb piros, a modul hiánya miatt): 11 eset `tests/unit/xlsx-sheet-patch.test.ts`-ben.
- [x] **T2** `src/lib/xlsx-sheet-patch.ts` a zöldig.
- [x] **T3** `scripts/patch-mc-export.ts <xlsx> --ids <fájl>[,<fájl>] [--out <xlsx> | --in-place] [--remote <rclone-útvonal>] [--client erste]`. Kapcsoló nélkül csak jelent. `--in-place`: a futás elején és az írás előtt a fájl md5-je azonos; `--remote` esetén a Drive-szerver md5-je is azonos az írás előtt; írás helyben (truncate, nem rename → ugyanaz a fájl-id); utána a visszaolvasott md5 = a kimenet. A szerver-oldali utóellenőrzés parancsát kiírja.
- [x] **T4** Párhuzamos futás a mai alapon (scratchpad-másolatokon, a Drive-ot csak olvasva):
  - A DB-ellenőrzés 0 hibát talált: minden célsor aktív és benne van a táblában, a célsorok többi oszlopa = DB (a `101.0` → `101` normalizálás kell hozzá, és bevált); a nem célsoroknál nincs elmaradás. 2493 sor × 5 cella, célsor = DB 2493/2493.
  - **A jóslat bevált:** a TS-kimenet és az élesbe ment python-kimenet tagonként azonos (név, sorrend, dátum, tartalom), 621 651 bájt mindkettő.
  - **Elsőre nem jött be:** a JSZip két mappa-bejegyzést tett a zipbe (`xl/`, `xl/worksheets/`), és új dátumot adott a `sheet2.xml`-nek. A unit-teszt nem fogta meg, mert a fixture-ben is voltak mappák. Erre lett egy új, előbb piros teszt (nincs új zip-tag, a dátum marad), és a javítás (`createFolders: false`, `date`). Ami nem tartható meg: a tagok unix mód-bitjei (az eredetin 0600, a JSZip nem olvassa őket). Az Excel és a Sheets nem nézi ezeket, a kódban ez dokumentálva van.
  - A három út próbája: szándékosan elavított célsor-oszlop (18229 `file_name`) → „NEM írok”, a fájl érintetlen; `--remote` eltérő Drive-példánnyal → elutasítva, írás nélkül; `--in-place` scratch-fájlon → helyben írva, a visszaolvasott md5 = a kimenet.
- [x] **T5** typecheck 0 hiba; eslint a három új fájlon 0 hiba; a unit suite 46 fájl, 434 teszt zöld. Az integrációs suite-ot nem futtattam: app-kódot és sémát nem érint, a szkript csak olvasta az éles DB-t. Diff-review: önellenőrzés a terv ellen (kétirányú ajtó, új fájlok). Bump nincs (tooling, az app nem importálja).

**Használat legközelebb** (Robi go-ja és a böngészőben zárt fájl után):
`npx tsx --env-file=.env.local scripts/patch-mc-export.ts "<mount>/mc-export NN.xlsx" --ids <id-lista.txt> --in-place --remote "gdrive:Data/ERSTE HU/_messagingmatrix.ai/mc-export NN.xlsx"`, előtte ugyanez `--in-place` nélkül (csak jelentés).

## 2026-11-23 — B box: Postgres 16.14 → 16.16 (KÉSZ 2026-11-24, a DB 16.16-on; a mentések törlése Robi go-jára vár)

Kérés: Robi, 2026-11-23: „kéne majd egy docker update is — vagyis postgres 16.16 kéne”. Végrehajtó: a „B box Node 24” session által indított side-session. Box-tények, parancsok, digestek: az infra-map „Box B” és a review-kérés (`~/agent-bus/requests/20261123-2358-mm6-boxb-pg1616.md`); ide nem kerülnek.

**Touches:** a közös Postgres-konténer image-e a box compose-fájljában (csak a `db` szolgáltatás). Közvetlenül érintett: mindkét tenant, a Supabase `meta` és `studio`, a Mac DB-tunnelje (helyi dev, más sessionök szkriptjei), a régi Nexus maradvány-DB-je. Nem érintett: MinIO, customBrain, nginx, pm2. Szemantikai modell nincs; a `REBUILD_SPEC.md` (2026-09-06) a DB-futtatókörnyezetről nem szól, a §8.3 éjszakai mentést ír (lásd mellék-lelet 1).

**Megfigyelve (csak olvasva, 2026-11-23 22:52–22:58 UTC):**
- A konténer 16.14 (Debian 13, glibc 2.41), a compose tagre hivatkozik, digest nélkül. Az adat egy nevesített docker-kötetben van (164 MB), nem bind mountban.
- DB-k: az `mm6` 99 MB, a régi `nexus` 9 MB, és a `postgres`. Mind libc-collation `en_US.utf8`, collation-verzió 2.41. Kiterjesztés csak `plpgsql`; minden index btree; nincs `bpchar` oszlop, nincs view.
- Kliensek: a két tenant postgres.js-poolja (6 idle kapcsolat); a Mac tunnelje figyel, de most nincs rajta kliens. A customBrain nem használja ezt a DB-t.
- Docker Hub: a `postgres:16` = `16.16` = `16.16-trixie` (ugyanaz a digest, 2026-11-18). A bookworm-változatot nem használjuk: a glibc-váltás a text-indexek rendezését érintené. A régi 16.14-es digest a Hubon és helyben is megvan.
- Kiadási jegyzetek (16.15: 2026-08-13, 16.16: 2026-11-12): dump/restore nem kell. A REINDEX-esetekből a btree_gist, az ltree, a btree `bpchar`, a GIN és a pg_trgm GiST nálunk nem áll fenn. **A TOAST-index-eset (REINDEX CONCURRENTLY után) ismeretlen:** a B2 amcheckje mutatja meg. Kb. 70 CVE; ezeket egyenként nem értékeltem. A lokális elérés és a szuperuser-appok csak a jogosultság-emelős osztályt szűkítik; a várakozás oka a szétválaszthatóság, nem a bizonyított alacsony kockázat. A postgresql.org/support/security szerint a CVE-2026-120139…120154 sáv a 16.16-ban javítva van. Kivétel: a -120142 (18.7, 17.12) és a -120144 (csak 18.7), ezekhez a lap nem sorol 16.x-javítást. Valószínűleg a 16 nem érintett; ezt nem néztem meg.

**Door:** egyirányú (élő infrastruktúra gitten kívül; a visszaállítás éles adatot érinthet), visszaállítási eljárásokkal: a régi image digesttel, a leállított adatkönyvtár hideg másolata, és egy logikai dump. A hatókör mindkét tenant egyszerre, 5–7 perc maint mögött, éjjel. Kifelé semmi nem megy. A B2 után friss kontextusú reviewer nézi meg a box állapotát.

**Prediction:**
- `version()` = 16.16; a táblánkénti pontos sorszám előtte és utána egyezik; a collation-verzió 2.41, mismatch-figyelmeztetés nincs.
- Mindkét tenanton `/login` 200, `/api/config-public` 200 (ez DB-olvasás munkamenet nélkül), és a hitelesített olvasás rendben; a pm2 restart-számláló nem nő.
- Ismeretlen: ír-e a postgres.js a hibalogba a szerveroldalon lezárt idle kapcsolatokról. Ha egy app nem kapcsolódik vissza, az lelet: megállok, és Robi dönt a `pm2 restart`-ról (maint mögött).

**Seam:** nincs kódváltozás. A próbák a DB SQL-felületén (verzió, sorszám, collation) és a tenantok HTTP-felületén futnak.

**Időzítés:** a restart (B2) a Node 24-csere ablakain kívül: az N6 lezárása + legalább 24 óra után, és nem a body-limit-deploy napján. Az időpontot Robi választja. A B1 nem indít újra semmit; mehet korábban is, de nem egy N-lépés előtti vagy utáni órában.

**Lépések (mindegyik Robi külön go-jával). Érvényes: terv v3 + v3.1** (`~/agent-bus/requests/20261124-0050-mm6-boxb-pg1616-v3.md`, benne a parancsok és a visszaállítás állapotonként):
- [x] **B1 — kész, 2026-11-24 07:39–07:43 UTC** (Robi: „run it”). Élő szolgáltatáshoz nem nyúlt: a live DB 16.14-en fut tovább (indult 2026-11-23 11:21), a live compose sha256-ja változatlan, a pm2 restart-számlálók változatlanok (erste 1, telekom 0).
  - **Dump:** globals + `mm6` 5,2 MB + `nexus` 80 KB + `postgres` (üres) custom formátumban, 0600, sha256. A TOC visszaolvasva (198, illetve 117 bejegyzés). A dump saját sorszámai: `mm6` 24 tábla / 63 252 sor, `nexus` 15 / 943; ez egyezett az élővel. **Ez az első PG-mentés 2026-06-28 óta.**
  - **Konfig:** a négy konfigfájl a data dir-en kívül; a live `pg_hba` a konténeren belül a 127.0.0.1-re `replication`-t is trust-tal enged, ezért kell a CA kérte `replication`-reject a fence-be.
  - **Image:** a 16.16 digesttel pullolva, a helyi `postgres:16` tag nem mozdult (= a 16.14-es digest, az R0 feltétele). Mindkét pontos hivatkozás helyben indul.
  - **R3-próba** (háló nélküli mini compose, régi image): init 4 s, restore 11 s, a sorszám = a dump; konfig + fence-elt `pg_hba` bemásolva (`999:999 600`, sha256), indítás fence alatt: 4 reject elöl, 0 szabályhiba, a TCP-próba „rejects”, a sorszám egyezik.
  - **Csere-próba** ugyanott: 16.16 1 s alatt indul; a konténer image-e = az új digest; a fence él; a sorszám egyezik; collation 2.41 mind a négy DB-ben, mismatch nincs; **amcheck: 502 btree index (`mm6` 275, `nexus` 227, a TOAST-indexekkel), heapallindexed, 0 hiba, 2 s.**
  - **R1-próba:** egy közbeiktatott írás (próbatábla, insert + update) után vissza 16.14-re: 1 s, a sorszám = a friss referencia, az update látszik.
  - **Logok:** FATAL csak a három szándékos fence-próba „pg_hba.conf rejects connection”-je.
  - **Időmérés:** tar 1 s, kibontás < 1 s, indítások 1 s. A B2 6. lépése másodpercekben mérhető, a maint-plafon marad 15 perc.
  - **Compose-jelöltek** (az új és a visszaállító) a live mellett, 0600, egyenként 1 sor eltéréssel; a `config --images` a pontos hivatkozást mutatja.
  - **A terv szerint menet közben javítottam:** az üres `postgres` DB-nek 0 TOC-bejegyzése van (a `grep -c` 1-gyel lépett ki); a `pipefail` mellett a `| grep -q` SIGPIPE-ot adott. Az első félbeszakadt eldobható konténert név szerint töröltem. Mindkettő a szkript hibája volt, nem a DB-é; a szkriptek fail-fast leálltak, élő szolgáltatást nem érintettek.
  - A box-tények (útvonalak, a digest, a jelöltek neve) az infra-map ideiglenes „Postgres 16.14 → 16.16” sorában vannak.
- **B1 — az eredeti terv:**
  - dump a futó 16.14-ből (globals + DB-nként custom formátum) a Hetzner-kötetre, root-only, sha256; a referencia-sorszámok magából a dumpból; a live konfigfájlok másolata a data dir-en kívül;
  - a 16.16-os image szándékos pullja digesttel (a régi tag nem mozdul); mindkét pontos hivatkozás helyben indul;
  - **az R3 próbája** egy háló nélküli mini compose-ban: restore a régi image-be (a `postgres` DB `-C` nélkül), a konfig és a fence-elt `pg_hba` bemásolva, indítás fence alatt, sorszám;
  - **a csere és az R1 próbája** ugyanezen a könyvtáron: 16.16 (sorszám, collation, `amcheck` minden btree-n, időmérés), egy közbeiktatott írás, majd vissza 16.14-re (friss sorszám);
  - két compose-jelölt (az új és a visszaállító), egyenként 1 sor eltéréssel; az élő fájl érintetlen;
  - a mért idő adja a B2 maint-plafonját (legalább 15 perc).
- [x] **B2 — kész, 2026-11-24 08:09:53–08:11:07 UTC, a DB 16.16-on.** Robi go-ja: „b2 to now!”. 07:55-kor még a tervezett ablakot választotta, utána felülírta. A futás így **az N3-figyelés alatt és munkaidőben** volt, ez Robi kifejezett kivétele az időzítési szabály alól. A B box-session előtte és utána is értesítve. Javaslat (Robi dönt): az N4 legkorábban a B2 + 24 óra, vagyis 11-25 08:11 UTC, hogy mindkét változásnak legyen saját figyelése.
  - **Kiesés:** maint 74 s mindkét tenanton (becsült 5–7 perc). A Mac DB-tunnel agentje közben ki volt kapcsolva.
  - **Előfeltételek (08:04):**
    - a live compose = a B1-es; a `postgres:16` = a régi digest;
    - kliens csak a tenantok 11 idle postgres.js-e; Mac-tunnel-kliens nincs;
    - kiterjesztés csak `plpgsql`, a `shared_preload_libraries` üres;
    - disk: / 16,9 G, a kötet 87 G szabad; available memória 2374 MB.
  - **Fence:** a konfig = a B1-es (sha256, 4 fájl). Fence telepítve (`999:999 600`), 11 backend terminálva, 0 maradt. A TCP-próba a konténerben és a host oldalán (az appok útja) is „rejects”. W1 = W0.
  - **Végső dump:** TOC 198/117. A dump-sorszám `mm6` 24/63 252, `nexus` 15/943; az élő sorszám ezzel egyezik.
  - **Hideg másolat:** CHECKPOINT; a leállás tiszta (a log és a `pg_controldata` is „shut down”); tar 1936 tag = a fájlok száma, 164 MB, 2 s.
  - **6a/6b/6c a kibontott valódi PGDATA-n:** mindhárom indítás rendben, a sorszám mindháromban = a dump.
    - 6a (régi image): a fence él.
    - 6b (16.16): collation 2.41 mind a négy DB-ben; a logban nincs WARNING; **amcheck 502 btree index (`mm6` 275, `nexus` 227), heapallindexed, 0 hiba, 2 s.** A TOAST-ismeretlen ezzel lezárva.
    - 6c (újra 16.14): rendben.
  - **Csere (08:10:33):**
    - a compose = a jelölt (1 sor eltérés a mentéshez képest); csak a `db` jött újra létre, `--pull never`;
    - healthy; az image ID = az új; `PostgreSQL 16.16 (Debian 16.16-1.pgdg13+1)`; a `data_directory` változatlan;
    - a sorszám = a dump; collation ok; a fence él;
    - a logban csak az 1 szándékos fence-elutasítás.
  - **Unfence (08:10:56):** a `pg_hba` = az eredeti (sha256, `999:999 600`), 7 szabály, 0 hiba. A meta és a studio healthy; nem jöttek újra létre.
  - **Loopback, maint mögött:** mindkét tenanton `/login` 200, `/api/config-public` 200, `/api/events` munkamenet nélkül 401. **A postgres.js app-restart nélkül újrakapcsolódott.** A pm2 restart-számlálók változatlanok (erste 1, telekom 0). A hibalogban nincs új sor (159/150).
  - **Megnyitás után:**
    - publikus `/login` 200 mindkettőn;
    - erste: MM MCP `matrix_status` rendben (180 audience, 92 topic, 2945 üzenet);
    - telekom: Robi Chrome-jában a dashboard és a Drafts (22) betölt, a konzolban nincs hiba;
    - a tunnelen át `select version()` = 16.16;
    - a hibalogban nincs új sor a 10. lépés óta; 11 postgres.js-kapcsolat;
    - eldobható konténer, `coldtest` vagy maint-flag nem maradt.
  - **Prediction vs. valóság:** minden egyezett; a kiesés rövidebb lett a becsültnél (74 s, nem 5–7 perc). Visszaállításra nem volt szükség.
  - A box-tények (a mentések helye, a compose-mentés neve, a visszaállító fájl) az infra-map ideiglenes PG-sorában vannak.
- **B2 — a terv:**
  - előfeltételek: csak a két tenant és a meta kliense van a DB-n, a Mac-tunnelen nincs kliens, szerveren belüli író nincs; disk számmal; log-alapvonal a maint előtt;
  - maint on mindkét tenanton, a Mac DB-tunnel agentje ki (a 12. lépésig), drain;
  - konfig-mentés a data dir-en kívülre; **fence a DB szintjén**: TCP-kapcsolat nem jöhet be (pg_hba reject, `replication` is; reload; tulajdonos/jog ellenőrizve), a többi kliens terminálva, a TCP-próba bukik;
  - végső dump; leállítás, „shut down” ellenőrizve, hideg másolat;
  - **a hideg másolat kibontásán három indítás:** régi image (R2-út), 16.16 + `amcheck` (a csere útja a valódi PGDATA-n), újra régi (R1-út);
  - compose-csere, csak a `db` újraindítása `--pull never`-rel; az image ID = az új; próbák fence mögött;
  - **unfence = a „nincs automatikus visszaút” pont** (minden unfence az, a visszaállításokon belül is): utána csak a fence alatti R1 megy magától, az R2/R3 csak Robi döntésével, kimondott adatvesztéssel;
  - loopback app-próbák maint mögött (`/login`, `/api/config-public`, 401); ha a postgres.js nem kapcsolódik vissza, az lelet, és Robi dönt;
  - maint off, tunnel vissza; publikus `/login`; hitelesített olvasás (erste: MM MCP `matrix_status`, egy ismert írás a token `last_used_at`-jába; telekom: Robi Chrome-jában); a tunnelen át 16.16; restart-számláló; a hibalog mindkét alapvonalhoz mérve.
  - Becsült kiesés: 5–7 perc.
- [x] **B3. Lezárás — kész 2026-11-24** (Robi: „Yes, run B3”):
  - **Box-review** friss kontextusú `box-mm` agenttel, csak olvasva: **OK with findings.** Minden állítást újra megmért, és mind igaz:
    - a compose 1 sorral tér el a mentéstől; az image ID = a pinelt digest; healthy, 0 restart;
    - a `pg_hba` = az eredeti (`999:999 600`, 7 szabály, nincs reject); a mentések 0700/0600, root, a `sha256sum -c` zöld;
    - nincs maradék konténer, `coldtest`/`r3-data` vagy maint-flag; a visszaállító compose és a régi image megvan;
    - a DB-logban 1 FATAL (a szándékos fence-próba), indulás crash recovery nélkül;
    - a DB-port csak a 127.0.0.1-en; mindkét tenant 200; a hibalogban nincs új sor.
  - **A review leletei:**
    1. *Közepes:* a mentésekben ott a szuperuser SCRAM-hash és a teljes adat (`globals.sql`, a dumpok, a hideg tar). A 0600 root itt keveset véd, mert minden app rootként fut. → a megtartás lejártakor törölni; a B1-mappa a B2-esnél korábban is mehet. Törlés csak Robi go-jával.
    2. *Közepes, régi:* mindkét tenant a `postgres` szuperuserrel csatlakozik (= a 2. mellék-lelet); külön terv.
    3. *Alacsony:* a régi 16.14 image és a `.bak*` compose-ok a visszaállításért maradnak; a 7 nap után, külön go-val törölhetők.
    4. *Info:* a konténeren belüli trust-szabályok az image alapértékei; kívülről nem érhetők el.
  - **Nem ellenőrizte:** hogy a Hetzner-kötet titkosított-e, és hogy van-e mentés a boxon kívül; a tunnelt (azt én néztem a B2-ben); a hitelesített appfolyamokat; a CVE-listát.
  - **Infra-map:** az ideiglenes sor helyére a végleges DB-sor került:
    - a pinelt digest, a release notes linkjei;
    - a trixie/glibc-szabály; a kötet és a 127.0.0.1-es port;
    - mindkét mentés, és hogy a mentés csak kézi;
    - a visszaállítás és a javasolt megtartás.
    Kijavítottam a régi „images are `:latest`” sort is: csak a MinIO az, a meta és a studio verziótaggel fut.
  - **Robi dönt** (minden törlés egyirányú, mindegyik külön go):
    - **megtartás — Robi jóváhagyta (2026-11-24: „Yes, approve retention”):** a dumpok és a hideg tar 2026-12-08-ig, a régi 16.14 image (és vele a visszaállító compose) 2026-12-01-ig. A törlés maga a dátumon is külön go-t kér (egyirányú);
    - a `nexus` maradvány-DB dumpolva eldobható-e.

**Review (2026-11-24):**
- *Mi ment jól:*
  - Három review-kör (v1 és v2 Codex Stop, v3 OK) a fence-t, az unfence-határt és az R0–R3 visszautat hozta.
  - A B1 próbái miatt a B2-ben nem volt meglepetés: minden lépés a próbázott parancs volt. A kiesés 74 s lett a becsült 5–7 perc helyett.
  - A postgres.js app-restart nélkül kapcsolódott vissza.
- *Ami eltért:* az időzítés. A terv az N6 + 24 órát írta; Robi kifejezetten felülírta („b2 to now!”), így a csere az N3-figyelésbe esett. Javasolt következmény: az N4 legkorábban 11-25 08:11 UTC. A B box-session tud róla.
- *Szkripthibák a B1-ben* (fail-fast megállt, élő nem sérült):
  - a `grep -c` 0 találatnál 1-gyel lép ki;
  - `pipefail` mellett a `| grep -q` SIGPIPE-ot (141) ad.
- *Javaslat a lecke helyére (Robi dönt):* egy sor egy standards-fájlba a box-szkriptekhez: „`set -euo pipefail` alatt kimenetet változóba, majd `case`; soha `| grep -q`; `grep -c … || true`”. Önellenőrző alternatíva a `shellcheck` volna, de ezt a két hibát nem jelzi megbízhatóan, ezért a standards-sort javaslom.
- *Verzióbump:* nincs, appkód nem változott.

**Mellék-leletek (nem ennek a cserének a részei, Robi dönt):**
1. **A közös PG-ről nincs rendszeres mentés** — a CA szerint ez a legnagyobb valódi kockázat, nem a 16.14. A boxon és a Macen sincs rá cron vagy timer; az utolsó dump 2026-06-28-i. A spec §8.3 még éjszakai mentést ígér (az SQLite-korszakból). Hetzner-szintű mentés: nem tudom. **Külön, első prioritású tétel; új cron, ezért előbb push-back kérdés Robinak: van-e Hetzner-szintű mentés?** (A CA javaslata: napi `pg_dump -Fc` a Hetzner-kötetre, rotáció, havonta egy restore-próba, a B1 parancsaiból.)
2. Mindkét tenant és a Mac-tunnel szuperuserként csatlakozik a DB-hez (külön terv: legkisebb jogosultságú app-szerep).
3. A MinIO image nincs pinelve (`:latest`); ugyanaz a véletlen-pull kockázat, amit a B2 a DB-nél megszüntet (külön kis szelet, ugyanazzal a digest-pin mintával).

**Planning review:**
- **v1** (`…-2358-mm6-boxb-pg1616.md`): CA OK with changes, Codex **Stop**. Codex: a maint gate a DB-írást nem zárja ki; a visszaút-határ ellentmondásos; a mentés-ellenőrzés nem áll meg minden hibán; a door egyirányú; a kizárások túloznak.
- **v2** (`…-0025-…-v2.md`, fence + hideg-másolat-próba + dump-sorszám): CA OK with changes, Codex **Stop**. Codex: a határ az unfence, nem a maint off; a konfig-helyreállítás ne függjön ideiglenes fájltól; a hitelesített próba indoklása hibás volt. A munkamenet a live `users`-sort is olvassa, a valódi korlát a hitelesítő adat.
- **v3** (`…-0050-…-v3.md`): **CA OK with changes, Codex OK with changes, Stop nincs.** A módosítások v3.1-ként a kérés végén, és a fenti lépésekben.

## 2026-11-24 — Shares oldal: előnézet-oszlop, méretválasztó, szűrősáv (KÉSZ az ágon; bump és deploy Robi go-jára vár)

Robi kérése (szó szerint): „erre az oldalra kéne a cím elé egy 3 mini thumbnailes, preview a shareből, legyen létethető a preview, 1080x1080 vagy 300x250 vagy ha az sincs négyzetes szerű méretekből legyen a preview, ne a mréeteket sorolja fel a preview, hanem a shareben lévő mc és mc vrainatokat, a toolbárba beerülhetnegy egy 32 64 128 256 pixeles thumbnail size selector egy view boxba, ez a magasságát adja meg a preview thumnailnek, és kéne egy filter az oldal ttetejére mint a creative libraryba, share névre, mc-re, kreatívon lévő szövegre lehessen szürni és product lehullóra is”.
0. lépés (2026-11-24): Robi „Igen, építsd”; a „létethető” = **léptethető** (nyilakkal tovább lehet lapozni a share további MC-ire).
Ág: `claude/shares-preview-filter-5b03b5` (worktree `exciting-leakey-7043bd`).
Robi jóváhagyása (2026-11-24): „Mehet”; a léptetés hármasával; a picker is az MC-nkénti választást kapja (3. döntés).

**Touches:**
- A `/shares` admin lista: REBUILD_SPEC §6.10b (Drive `mm6-docs/REBUILD_SPEC.md`, 2026-09-06). **A dokumentum ezen a ponton elavult:** a Refresh (6.122.0, 6.131.0, 6.132.0) nincs benne. Kód: `src/app/(app)/shares/SharesView.tsx`.
- `GET /api/share-galleries` válasza (§3.10, §4.7: a lista-válasz hordozza a soronkénti számlálókat): `src/app/api/share-galleries/route.ts`.
- A share-snapshot (`share_galleries.metadata`, §3.10) olvasói: `shareThumbs` (`src/lib/share-snapshot.ts`, az „Add to shared” picker 4 képe) és `shareProducts` (`src/lib/share-metadata.ts`, a dashboard product-szűrője).
- Szomszédok: a szűrő-nyelv (§7.7, `parseSearchQuery`, `src/lib/search-query.ts`), a `MultiPill` Product legördülő és a `toggle-group` / `ToggleBtn` (matrix View/Density), a nyilvános galéria kép-URL-jei (`/share/[id]/file/…?thumb=`, `/publicshortcut/…`; §6.10: a `?thumb=` kérés nem számít letöltésnek).
- Szemantikai modell nincs; ezt a változást egyik modell sem fedi. A fogalmak (share, snapshot, matrix cell vs creative, MC/variáns) a specből.

**Mért tények (élő DB, csak olvasás, 2026-11-24):**
- Erste: 44 share; 206 matrix cell, 1121 creative, 3 asset. Minden snapshot-creative-nek van MC-száma; 275 share×MC csoport. A leggyakoribb méretek: 1080x1080 (248), 300x250 (200), 640x360, 1200x628, 300x600, 970x250.
- **A kreatívon lévő szöveg nincs a snapshotban:** a snapshot-creative-ek közül 40/1121-ben van `imageText` (a legtöbb share régebbi a képolvasásnál). A `creatives` táblában a 943 még meglévő sorból 895-nek van. Ezért a szöveget a `creatives` táblából olvasom id szerint (kliensre szűrve, 500-as IN-darabokban, mint a `shareThumbs`), a törölt soroknál a snapshot értékével. Share-enként deduplikálva ez ~21 KB képszöveg és ~10 KB matrix-copy az egész listára.
- `db-reads.md`: a node-postgres/Drizzle nem vág csendben 1000 sornál; a share-lista maga ~45 sor. Az IN-listák darabolva mennek.

**Door:** kétirányú. Csak olvasás és UI: nincs séma, migráció vagy adatírás, a `git revert` visszaviszi. Blast radius: a `/shares` oldal, a `GET /api/share-galleries` válasza (új mezők; a meglévők változatlanok), és ha a 3. döntést elfogadod, a picker thumbjai. Deploy nem része: külön go, a Node-csere után.

**Prediction:**
- Változik: a lista-válasz soronként `previews` (MC/variánsonként egy kép, a nézői sorrendben), `products` és `searchText` mezőt kap. A táblában a Title elé kerül egy Preview oszlop (3 thumb, ‹ › léptetés), a fejlécbe szűrőmező, Product legördülő és Clear, a jobb toolbarba egy „View” doboz a 32/64/128/256-os választóval. A sormagasság a választott thumb-magasságot követi.
- Változatlan: a többi oszlop, a rendezés, a kijelölés (shift is), a Refresh / Archive / Restore / Copy link, a nézettség- és letöltés-számlálók, a nyilvános galéria.
- Tesztek mutatják: unit (méret-preferencia, MC-csoportosítás, szöveg, szűrő-mezők), integráció valós PG-n (a route új mezői; a `creatives.image_text`-re akkor is talál, ha a snapshotban nincs).
- Ismeretlen: a matrix-cellák előnézete a teljes PNG, kisebb változata nincs (a nyilvános galéria is ezt tölti, `loading="lazy"`). Ha a lista ettől lassú, külön szelet lesz: `?thumb=` a `/publicshortcut` matrix-ágára.

**Seam:**
- Új tiszta modul `src/lib/share-list.ts`: `pickPreviewSize(sizes)`, `sharePreviewGroups(meta)`, `shareSearchText(meta, textById)`, `shareSearchFields(row)`. Unit-teszt: `tests/unit/share-list.test.ts`.
- `GET /api/share-galleries`: integrációs teszt a válaszra (`tests/integration/api/share-galleries-list.test.ts`).

**Döntések (ajánlott default, Robi felülírhatja):**
1. Méret: 1080x1080, ha nincs, 300x250, ha az sincs, a négyzethez legközelebbi (a `|ln(w/h)|` minimuma; döntetlennél a nagyobb terület, aztán a sorrendben első).
2. Csoport = MC-szám + variáns (MC12a és MC12b két kép); egy MC-ből egy kép, akárhány mérete vagy közönség-másolata van. MC nélküli tétel (asset) fájlonként egy csoport.
3. **Mechanizmus-fix a pickerben is.** A `shareThumbs` ma „az első 4 tételt” adja, ami egy matrix-share-nél ugyanaz az MC négy méretben, pont az, amit itt nem kérsz. A picker első 4 képét ugyanaz a csoportosító adja. Testvér-teszt: egy MC három méretével a mai `shareThumbs` 3 egyforma képet ad (piros), utána MC-nként egyet.
4. Léptetés: a ‹ › hármasával lapoz (1–3, 4–6 …), tooltipben „4–6 / 12”. Legfeljebb 3 MC-nél nincs nyíl.
5. Szöveg-szűrő: a szabad szöveg = share-név + MC-címkék + a kreatívon lévő szöveg (`image_text`; matrix cellánál headline, copy1, copy2, disclaimer, cta). Az `mc:` prefix az MC-re szűr. A képleírás (`image_description`) nem kerül bele, mert az nem a kreatívon lévő szöveg. A többi prefix (a: t: s: p: date:) itt nem él, a placeholder ezt mutatja.
6. Product: a meglévő `shareProducts` (a dashboard is ezt használja): a creative `product`-ja, matrix cellánál a topic-előtag. `MultiPill`, „(none)” opcióval.
7. Perzisztencia: `mm6_shares_filter_search`, `mm6_shares_filter_products`, `mm6_shares_preview_height` (alap: 64 px).
8. Fájl-thumbnál a választott magasság kétszereséhez legközelebbi meglévő szélesség-tier (80/200/400/800).

**Szeletek:**
- [x] **S1** `share-list.ts` + unit-tesztek (előbb piros). Független.
- [ ] **S2** Route: `previews` / `products` / `searchText` a lista-válaszban; a `shareThumbs` a csoportokra épül; integrációs teszt (előbb piros). S1 után.
- [ ] **S3** UI: Preview oszlop, léptetés, „View” doboz a méretválasztóval. S2 után.
- [ ] **S4** UI: szűrősáv (szöveg, Product, Clear) a fejlécben; a `toolbar__count` a szűrt számot mutatja. S2 után, S3-tól független.
- [x] **S5** Ellenőrzés: `npx tsc --noEmit`, eslint, `npm test` (unit + integráció). Helyi `dev:erste` böngészős próba; ez az élő DB-t olvassa, ezért csak nézelődés: nincs Refresh, Archive, és nem nyitok meg `/share/[id]` oldalt (az view-t számol). `component-inventory.md` frissítése, review-szakasz, minor bump-javaslat.

### Review (2026-11-24)

**Ami elkészült** (`claude/shares-preview-filter-5b03b5`):
- `src/lib/share-list.ts` (új, tiszta): méretválasztás, MC-csoportosítás, a kreatívon lévő szöveg, a szűrő-mezők és a sor-szűrő.
- `src/lib/share-snapshot.ts`: új `sharePreviews` (minden MC egy képpel, URL-lel) és `shareSearchTexts` (a `creatives.image_text` id szerint, kliensre szűrve, 500-as darabokban). A `shareThumbs` (picker) mostantól a `sharePreviews` első 4 elemét adja.
- `GET /api/share-galleries`: soronként `previews`, `products`, `searchText`. A meglévő mezők és a `?thumbs=1` változatlanok.
- `SharesView.tsx`: Preview oszlop a Title előtt (3 kép, ‹ › hármasával), szűrősáv a fejlécben (szöveg + Product + Clear), „View” doboz a jobb toolbarban (32/64/128/256, alap 64). A fejléc „N selected” száma a látható kijelölteket számolja, és van külön üres állapot arra, ha a szűrőre nincs találat.
- `component-inventory.md`: `share-preview-strip`, `shares-view-controls`, `shares-table__cell--preview`.

**Ellenőrzés:** `npx tsc --noEmit` 0 hiba. `npm run lint` 0 hiba, 145 warning; a módosított fájlokban eggyel kevesebb, mint előtte (a `rows`-useMemo warning megszűnt, a `RefreshThumb` `<img>`-warningja régi). `npm test`: 123 fájl, 1149 teszt zöld. Az új tesztek előbb pirosak voltak: unit 14 (`tests/unit/share-list.test.ts`), integráció 5 (`tests/integration/api/share-galleries-list.test.ts`, benne a picker testvér-tesztje: ma ugyanazt az MC-t 3× adta).
**Böngészős próba: nem volt.** Az oldal az élő DB valódi admin-belépését kéri, Robi a próbát kihagyatta. A képek helyben amúgy sem töltődnének be, mert a dev-env-ben nincs S3. A UI-t tehát csak a typecheck és a lint látta, szemmel senki: ez az első éles megnyitáskor derül ki.

**Jóslat vs. eredmény:**
- Bejött: az API új mezői, a `creatives`-ből olvasott szöveg (a snapshotban nincs), a picker javítása ugyanabból a csoportosítóból.
- Nem láttam előre, menet közben derült ki, és teszt fedi:
  1. **Archivált share:** a nyilvános fájl-proxy archivált share-re 404-et ad (`share-file.ts`). Ezért archivált share-nél a lista nem ad kép-URL-t, csak az MC-címkéket mutatja (§6.10b: archivált = nem nézhető).
  2. **SVG:** a `/share/[id]/file?thumb=` SVG-re nem a thumb-ágon fut, hanem a teljes fájlt adja, és **letöltést számol**. A lista SVG-re nem ad URL-t, így egy oldalbetöltés soha nem növeli a Downloads-t. Az élő share-ekben ma nincs SVG (png 987, jpeg 98, mp4 28, zip 12).
- Ismeretlen maradt: a matrix-cella előnézete a teljes PNG. Ha a lista ettől lassú, külön szelet: `?thumb=` a `/publicshortcut` matrix-ágára.

**Leletek, nem ebben a változásban (Robi dönt):**
- [ ] **Meglévő, rejtett hiba:** a nyilvános galéria (`ShareGallery.tsx` `thumbSrc`) SVG-fájlra is `?thumb=`-et kér, és ez letöltésnek számít, holott a §6.10 szerint a thumbnail sosem számít. Ma 0 SVG van share-ben. Mechanizmus-javítás: a file route `?thumb=` kérése sose számoljon letöltést (SVG-re szolgálja ki magát a fájlt, számláló nélkül).
- [ ] **REBUILD_SPEC §6.10b elavult** (Drive, 2026-09-06): nincs benne a Refresh, és most már a Preview oszlop, a szűrősáv és a View doboz sem.

**Verzió:** javaslat `6.132.2` → `6.133.0` (minor: új, felhasználónak látható funkció és új API-mezők). Robi dönt; a `package.json` és a `CHANGELOG.md` érintetlen. Deploy: nem történt; Robi külön go-ja kell, a B box Node-cseréje (N4–N8) után.


## 2026-11-25 — MC verzió (`version_no`, PMMID `-n_`): mutatás, kézi állítás, MCP-léptetés (KÉSZ, 6.135.0, main-be merge-ölve; deploy Robi go-jára vár)

Fogalmak (Robi, 2026-11-25): a **variáns** (`a`/`b`/`c`) párhuzamos változat, sosem verzió; a **verzió** (`version_no`, `-n_`, kreatív `_nN`) egy MC időbeli útja; a `version` oszlop csak a mentésszámláló (optimistic lock). Rögzítve: REBUILD_SPEC §21 (Drive, 2026-11-25) és a `project_version_vs_variant` memória.

**Megfigyelve (2026-11-25):** semmi nem lépteti a `version_no`-t. A create/promote/copy 1-et ír, a move megtartja, az XLSX-import a „Version” oszlopból veszi; nem írható (`WRITABLE_FIELDS`-ben nincs), a Naming fül nem mutatja. MC332a: mind a 11 példányon `version = 10`, `version_no = 1`. A spec §3.3 „Version bump” szabálya sosem készült el.

**Touches:** `messages` entitás (`src/lib/entities/messages.ts`: `findSiblings`, `regeneratedIdentity`), MCP (`src/lib/mcp.ts` + `McpTab.tsx` próza), MessageEditor Naming fül, és D2-től függően a feed-export carry-forward (`src/lib/feed-export.ts`, invariánsok: `project_adform_export_invariants` memória, §6.10a). Forrás: REBUILD_SPEC §3.3 + §21. Szemantikai modell nincs, ami lefedné.
**Door:** a kód kétirányú (`git revert`). Egy élő kártyán a léptetés első használata viszont kifelé hat: új PMMID kerül a `utm_cd26`-ba és a trafficked URL-be, ezt a DV360/AdForm oldalon újra kell traffickelni.
**Riport:** nem érinti; a monitoring számra és variánsra (+ audience) joinol, a `parsePmmid` a `-n_`-t figyelmen kívül hagyja.

### Robi döntései — **mind a négy az ajánlás szerint elfogadva** (Robi, 2026-11-25: „igen, külön sessionben”)
- [x] **D1 — helyben léptetés vagy új sor verziónként?** Ajánlás: **helyben** (egy kártya, nő az n). Ez illik a „valaminek az időbeli útja” jelentéshez és a kézi állításhoz. Az új sor verziónként (amit a §3.3 sejtetett) a `findSiblings`-et, a számozás ütközésvizsgálatát és a matrix-cellát is verzió-tudatossá tenné: sokkal nagyobb a hatósugara.
- [x] **D2 — feed:** helyben léptetéskor a régi PMMID-sor a következő exportban „eltávolítottnak” látszik, és ez **új feed-verziót kényszerít** (2. invariáns). Ajánlás: **mechanizmus-javítás** a carry-forwardban: ha egy feltöltött feed egyik sorának PMMID-jét a mostani build már nem állítja elő (mert az üzenetén megváltozott), a sort változatlanul, `IsActive=FALSE`-szal kell visszaadni, a 7. invariáns mintájára. Testvérei ugyanebből a mechanizmusból: a rekey (most blokkol, ha az id már kiment) és a move (most státusszal tiltva). Alternatíva: a léptetés tiltása, ha a kártya feltöltött feedben van (mint a rekeynél), de akkor élő kártyán nem lehetne verziót léptetni, pedig épp ez a cél.
- [x] **D3 — automatikus léptetés mentéskor: nem.** Autosave mellett minden mentés-köteg új PMMID-t adna. Csak kifejezett lépés léptet (Naming fül vagy MCP). Robi felülírhatja.
- [x] **D4 — kézi érték:** bármilyen egész ≥ 1 (lefelé is, javításhoz, vagy hogy egyezzen a leadott `_nN` fájlnévvel). Az MCP-léptetés +1-et ad, vagy egy megadott értéket.

### Jóslat
Léptetés után a kártya (Globalnál minden audience-példánya ugyanazon a tengelyen) `-n_2`-re végződő PMMID-t kap, és újraszámolódik a `utm_cd26` és a `final_trafficked_url` is. A `version` +1, és soronként van audit-bejegyzés. Ami nem változik: más variáns, a másik tengely névrokona, a monitoring összesítők, a képek. D2 ajánlásával a következő AdForm-export **hozzáfűz**: 1 új sor, a régi PMMID-sor `IsActive=FALSE`-szal, 0 eltávolított. Ismeretlen: hogyan kezeli az AdForm két sort ugyanazzal a lineitem-jellel, ha az egyik inaktív (carry-forwardnál ma is előfordul, de verzióváltásra még nem néztük).

### Seam
Entitás-függvény `setMessageVersionNo(clientId, id, expectedVersion, versionNo, scope: "local" | "global")` és a hozzá tartozó HTTP route (`POST /api/messages/[id]/version`, If-Match). Ide megy az integrációs teszt. **Nem** a PATCH-be: a PATCH szerződése, hogy a PMMID-et nem írja újra, és ha a `versionNo` írható mező lenne, a History-visszaállítás csendben visszaállítaná az n-t is.

### Szeletek (a review előtti lista, felülírva: az érvényes lista lent, „Szeletek (a review után …)”)
- [ ] **S1** Entitás + route: piros integrációs teszt előbb (Local: csak a kártya; Global: a testvérek, a másik tengely névrokona nem; PMMID/UTM újragenerálva; verzióütközésnél 409; tenant-izoláció). D1 után.
- [ ] **S2** MCP `mc_version_bump` (mc_label, version, `to` opcionális, `scope` **kötelező**, nincs alapérték, hogy az agent ne találgasson), plusz a `McpTab.tsx` prózája. S1 után.
- [ ] **S3** Naming fül: „Saved changes” (a `version`, csak olvasható) és „Version” (`version_no`, szerkeszthető, Alkalmaz gomb), a Global/Local kapcsoló szerint; előtte `~/.agents/standards/ui.md` és `component-inventory.md`. S1 után, S2-től független.
- [ ] **S4** Feed carry-forward mechanizmus-javítás (D2 szerint): piros teszt előbb (léptetés feltöltött feedben lévő kártyán → az export hozzáfűz, a régi sor `IsActive=FALSE`). S1 után. Egyirányú hatású terület (élő feed), ezért külön review.
- [ ] **S5** Ellenőrzés: `npx tsc --noEmit`, lint, `npm test`; a spec §21 frissítése „elkészült”-re; review-szakasz; minor bump-javaslat.

**Planning review:** új MCP-tool és feed-invariáns változik, tehát nem triviális; Robi D1–D4 döntése után Codex + Chief Architect.

### Planning review — verdiktek (2026-11-25, kérés: `~/agent-bus/requests/20261125-1402-mm6-mc-version-bump.md`)
- **Chief Architect: OK with changes** (`~/agent-bus/answers/20261125-1402-mm6-mc-version-bump.md`).
- **Codex: OK with changes** (`…/20261125-1402-mm6-mc-version-bump.codex.md`).

**Lelet a review előtt (megfigyelve, teszt-DB-n; az élő DB-ből csak olvasva a feed-szerkezet):** a D2 mechanizmusa **már létezik**. A `buildFeedRowSet` 7. szabálya nem azt nézi, megvan-e még az üzenet, hanem hogy a baseline sorának PMMID-jét a mostani build előállítja-e; ha nem, a sort verbatim, `IsActive=FALSE`-szal adja vissza. Próba a `POST /api/feed-exports` dry-runon, helyben `-n_1`→`-n_2`: `added 1, removed 0, changed 1`, döntés **append**. Az Erste valódi szerkezete (`Text:advert_id = {{id}}`, `ReportingLabel = {{pmmid}}-l_…`) mellett is append, mert a ReportingLabel tartalmazza a PMMID-et. A fenti D2/S4 „mechanizmus-javítás” tehát nem kell: az S4 őrző teszt lesz. Mellékág: ha egy kliens ReportingLabel-je nem tartalmazza a PMMID-et, a diff kulcsa ütközik, és az előnézet elnyeli az új sort („0 added”), a döntés akkor is append; ma egyik kliensnél sincs így.

**A reviewk nyomán változik a terv:**
- **Door, pontosítva (Codex 4):** a kód kétirányú, de egy élő kártya léptetése **egyirányú adatművelet**: a `git revert` nem adja vissza az éles PMMID-eket. Ezért a végén független, friss kontextusú review a diffre. Élő Erste-léptetés előtt Robi lépése: egy teszt line itemmel megnézni az AdFormban, mit kezd két azonos `advert_id`-jű sorral, ha az egyik inaktív (CA 5).
- **Konkurencia (Codex 1, CA 3):** az `updateMessage` megnézi a `version`-t, de az UPDATE már nem; egy átfedő PATCH a régi PMMID-ből számolt `utm_cd26`-ot írhatja vissza léptetés után, és két mentés ugyanazzal az If-Match-csel ma mindkettő átmegy. A léptetés egy tranzakció `SELECT … FOR UPDATE` sorzárral (primary + testvérek, id-sorrendben), If-Match csak a primaryn, a testvérek force + `version`+1, részleges siker nincs, audit a tranzakcióban, SSE a commit után. A többi író: `updateMessage` UPDATE-je feltételes (`version = expected`), a `propagateToSiblings` zárolva olvassa a testvéreket.
- **`pmmid.ts` (CA 1):** a `versionNo ?? version ?? 1` fallback csendben a mentésszámlálót tenné a `-n_`-be, ha egy projekció kihagyja a `versionNo`-t. A `?? version` kimegy, a `versionNo` kötelező; a v5-fixture teszt a `version`-t `versionNo`-ra fordítja (a v5-ben az a revíziószámláló volt).
- **Jogosultság (Codex 3):** tesztek: 401 session nélkül, demo-user elutasítva, tenant-izoláció, read/draft MCP-token nem látja az új toolt.
- **UI (Codex 2):** az Alkalmaz ugyanabba a mentés-sorosításba lép (`saveInFlightRef`), piszkos draftnál és konfliktusnál tiltva (a függő szerkesztés nem vész el, előbb mentődik), siker után a snapshot és a cache frissül, navigáció közben érkező válasz nem írja át a másik kártyát. Renderelt komponens-teszthez nincs harness (nincs testing-library), ezért a döntési logika tiszta modulba kerül unit-teszttel.
- **Jóslat, pontosítva (Codex 5, CA 7):** a „+1 sor, append” a Local esetre igaz 500 sor alatt; Globalnál audience-példányonként +1 sor, és az 500-as plafon továbbra is új feed-verziót kényszeríthet. A DEFAULT sor appendnél verbatim öröklődik (8. invariáns), tehát a régi `-n_`-t viszi. A share bundle zip-neve (`_nN`) a léptetés után az új verziót mutatja: szándékos, a kártya verzióját követi.

### Szeletek (a review után, ez az érvényes lista)
- [x] **S1a** `pmmid.ts`: a `?? version` fallback ki, `versionNo` kötelező; piros unit-teszt előbb.
- [x] **S1** `setMessageVersionNo` + `POST /api/messages/[id]/version`: piros integrációs tesztek előbb (Local; Global; másik tengely; másik variáns; 409; zárolt sor interleave; tenant; draft/archivált elutasítás; rossz érték; 401/demo; History-visszaállítás nem írja vissza; audit soronként).
- [x] **S1b** Mechanizmus-javítás a többi íróban: `updateMessage` feltételes UPDATE, `propagateToSiblings` zárolt olvasás. Piros, determinisztikus interleave-tesztek (sorzár + `pg_stat_activity` várakozó). Testvér: két mentés ugyanazzal az If-Match-csel ma mindkettő átmegy.
- [x] **S2** MCP `mc_version_bump` + `McpTab.tsx` próza; scope-teszt.
- [x] **S3** Naming fül: „Saved changes” + „Version” (Alkalmaz), Global/Local szerint; tiszta döntési modul + unit-teszt.
- [x] **S4** Feed-őrző tesztek: Erste-szerkezet, Local és Global, MM6-baseline és AdForm-referencia, DEFAULT sor változatlan; a ReportingLabel-PMMID nélküli mellékág jelenlegi viselkedése rögzítve.
- [x] **S4b — Robi jóváhagyta (2026-11-25), kész (`b3eaf85`):** az AdForm-referencia feltöltésekor a DEFAULT-MC névkeresése `version_no`-ra is szűr (`src/app/api/adform-snapshots/route.ts` ~284); helyben léptetés után ez nem talál nevet. Javaslat: number+variant(+tengely) szerint keressen, a `version_no` csak rangsoroljon; piros teszt előbb.
- [x] **S5** tsc, lint, `npm test`; független diff-review; spec §21 „built”-re (+ előfeltétel: a kliens feed-kulcsa tartalmazza a PMMID-et); review-szakasz; minor bump-javaslat. A review-leletek javítása: lent, „Review — R1–R7, S4b, címkék”.

### Review (2026-11-25)

**Ami elkészült** (`claude/mc-version-bump-903097`, commitok `0a13a0e`, `c2538ce`, `70e87b1`, `9ba6289`; nincs push, nincs deploy):
- `setMessageVersionNo` (`src/lib/entities/messages.ts`) + `POST /api/messages/[id]/version`: helyben léptetés, PMMID + trafficking újra, Local/Global (`findSiblings` halmaza), egy tranzakció sorzárral, audit a tranzakcióban, SSE a commit után; draft és archivált elutasítva. `versionNo` nincs a `WRITABLE_FIELDS`-ben.
- Mechanizmus-javítás (Codex 1): az `updateMessage` UPDATE-je feltételes (`version = expected`), a `propagateToSiblings` zárolva olvassa a testvéreket. Testvér-hiba, ami ezzel megszűnt: két mentés ugyanazzal az If-Match-csel mindkettő átment.
- `generatePmmid`: csak `versionNo`, a mentésszámlálóra visszaeső fallback kiment (CA 1).
- MCP `mc_version_bump` + „MC versions” szakasz a `McpTab.tsx`-ben.
- Naming fül: „Version” (Apply) + „Saved changes”; döntési logika `src/lib/version-apply.ts`. `component-inventory.md` frissítve.
- Feed: kódváltozás nincs, a 7. szabály már fedi; őrző tesztek (`tests/integration/api/feed-version-bump.test.ts`).

**Ellenőrzés:** `npx tsc --noEmit` 0 hiba. `npm run lint` 0 hiba, 145 warning (a `MessageEditor.tsx`-ben 20, mint a HEAD-en; az egyetlen új warningot kijavítottam). `npm test`: 130 fájl, 1228 teszt zöld. Az új tesztek előbb pirosak voltak (pmmid 1, version 25, írás-versenyek 3, MCP 7, version-apply 19). A feed-őrzők elsőre zöldek (a mechanizmus létezett); mutációval ellenőrizve: a 7. szabály kikapcsolásával 4 piros. A sorzár-teszt mutációval ellenőrizve: a `FOR UPDATE` nélkül piros.
**Böngészős próba: nem volt** (a `dev:erste` az élő DB-t írná). A Naming fület csak a typecheck, a lint és a unit-teszt látta.
**Spec:** REBUILD_SPEC §21 „Built”-re és §3.3 frissítve a Drive-on (2026-11-25, `cmp`-pel ellenőrizve). Memóriák: `project_version_vs_variant`, `project_adform_export_invariants` (7. szabály: PMMID-jelenlétre kulcsol).

**Jóslat vs. eredmény:** bejött a Local/Global, a PMMID/UTM-újragenerálás, az append. Nem láttam előre: a D2 mechanizmusa már létezett; a PATCH CAS nélkül nem védett a versenytől.

**Nyitott (átadó a következő sessionnek):**
- [x] **Független diff-review:** **OK with changes**, nincs Stop (teljes jelentés: megosztott jegyzetmappa, `mc-version-bump-review-2026-11-25.md`). A leleteket nem javítottam (token-plafon); a következő session dolga, **merge előtt**:
  - [x] **R1 (közepes)** rekey kaszkád (kész, `852a018`): zár nélkül olvas, CAS nélkül ír → léptetés után `pmmid`/`utm_cd26` régi `-n_`-vel. `messagesOnKey` `.orderBy(id).for("update")`; ugyanez a `moveMessages`-ben (UPDATE-be `version = source.version`). Piros interleave-teszt előbb (`tests/helpers/row-lock.ts`).
  - [x] R2 felső korlát a verzióra (int4), R3 a hamis „number/variant nem változik” komment + 404 helyett 409, R4 UI: Globalnál az „unchanged” ne tiltson, R5 UI: `onApply` nézze a `saveInFlightRef`-et (kész, `4db65a9`).
  - [x] R6 deploy előtt csak olvasva: `select count(*) from messages where version_no < 1` az élőn (a `generatePmmid` most dob rá). **Lefutott Robi go-jára, 2026-11-25: 0 sor** (read-only tranzakcióban, `transaction_read_only = on`; minden tenant, archiváltak is).
  - [x] R7 deadlock: `mc_update_batch` id-sorrendben ír (kész, `4db65a9`).
- [x] **S4b** kész (lásd fent).
- [x] ~~**Élő Erste-léptetés előtt** Robi lépése: AdForm teszt line item, két azonos `advert_id`-jű sor, az egyik inaktív.~~ nem kell (Robi, 2026-11-25): az AI label miatt új, 2027-es kreatív-sablon és új feedek jönnek, az Erste már most új, csökkentett 2027-es feedre áll át, így a régi feedben nem lesz élő verzióléptetés. 2027-ben az új kampánynevek miatt a feedet valószínűleg újra frissíteni kell, az januári feladat.
- [x] Deadlock-kockázat: az R7 megszüntette (a batch id-sorrendben ír).
- [x] Merge a main-be + bump 6.135.0 (Robi: „commit merge és bump minor”, 2026-11-25), `package.json` + `CHANGELOG.md`. Push nincs.
- [ ] Push + deploy: Robi go-ja kell; előtte deploy-terv Codex + Chief Architect review-val.

**Verzió:** javaslat `6.134.0` → `6.135.0` (minor: új HTTP route, új MCP-tool, felhasználónak látható Naming-fül változás; a 6.134.0-t közben az AI label vitte el). **Megemelve** (Robi: „bump minor”), `package.json` + `CHANGELOG.md`.

### Review — R1–R7, S4b, címkék (2026-11-25, `claude/mc-version-fixes-9f2cb2`)

Ez a branch a `claude/mc-version-bump-903097`-ből van vágva, és a teljes funkciót tartalmazza: **ezt kell merge-ölni** (a régit nem kell külön). Commitok: `852a018` (R1), `4db65a9` (R2–R5, R7), `b3eaf85` (S4b), `32b2c19` (címkék, MCP-szöveg). Nincs push, nincs deploy, nincs verziószám-emelés.

**Ami elkészült:**
- **R1** (`rekey.ts`, `messages.ts`): a rekey kaszkád a kártyákat sorzárral olvassa, id-sorrendben (`messagesOnKey(..., "lock")`; az előnézet zár nélkül, mátrix-sorrendben marad). A `moveMessages` UPDATE-je újraellenőrzi a mentett verziót (`version = source.version`); ütközéskor egy savepoint visszagörgeti a köteg már megírt tételeit, mert a hívók tranzakciója commitolná, amit a függvény visszaad. Testvér, ami ezzel megszűnt: a köteg közepén elbukó move eddig részlegesen ment volna át.
- **R2**: a kiadott verzió felső korlátja 2147483647 (a `version_no` oszlop Postgres `integer` típusának teteje): fölötte `MessageError`/400 és a Naming-fül parsere is elutasítja (eddig: DB-hiba, 500).
- **R3**: a hamis komment javítva (a move megváltoztathatja a variánst); ha a Global léptetés a zár alatt már nem találja a kártyát a number+variant sorai között, de a sor létezik, `version_mismatch` (409) a válasz, nem 404.
- **R4**: Globalnál az Apply nem tilt „unchanged”-dzsel a nyitott példány értékénél (a többi példány állhat máson).
- **R5**: az `onApply` a `saveInFlightRef`-et nézi, így két gyors Enter nem küld két POST-ot. **Teszt nincs rá**: nincs komponens-harness (nincs testing-library, a `tests/components` üres); csak tsc, lint és olvasás.
- **R7**: az `mc_update_batch` előbb minden tételt felold, aztán id-sorrendben ír, a választ a megadott sorrendben adja. Testvér, ami ezzel megszűnt: két köteg ellentétes sorrendben egymással is deadlockolt.
- **S4b** (`adform-snapshots/route.ts`): a DEFAULT-MC keresése number+variant szerint szűr, a többi csak rangsorol: a referencia saját audience-ein lévő példány (a feed tengelye), élő példány, a referencia kiadott verziója, végül a legrégebbi sor. Testvér, ami ezzel megszűnt: a régi `LIMIT 1` rendezés nélkül az Agentic névrokont is választhatta (teszttel pirosra hozva).
- **Címkék:** Naming fül „Released version” (`version_no`) és „Saved version” (`version`); ugyanez a három szó (variant, released version, saved version) az Apply-szövegekben, a route és a `setMessageVersionNo` hibaüzeneteiben, az `mc_version_bump` leírásában és a `McpTab.tsx` prózájában. Osztálynév: `message-editor__saved-version` (`component-inventory.md` frissítve).

**Piros előbb:** R1 3 teszt (rekey `-n_1` a `-n_2` helyett; move átment; köteg-visszagörgetés), R2 3 (DB-hiba `MessageError` helyett; route; parser), R3 1 (`not_found`), R4 1 (`unchanged`), R7 1 (`40P01 deadlock detected`), S4b 2 (csupasz `MC1a`; az Agentic névrokon neve). Őrző, elsőre zöld: a batch-válasz sorrendje, az S4b n1/n4 rangsor. Mutációval ellenőrizve: a move savepointja nélkül a visszagörgetés-teszt piros; az R3-javítás nélkül az R3-teszt piros.

**Ellenőrzés:** `npx tsc --noEmit` 0 hiba. `npm run lint` 0 hiba, 145 warning (mint előtte; az érintett fájlokban csak a `MessageEditor.tsx` régi 20 warningja). `npm test`: 131 fájl, 1243 teszt zöld (előtte 130 / 1228; +15 új). Böngészős próba: nem volt (a `dev:erste` az élő DB-t írná).

**Spec:** REBUILD_SPEC §21 a Drive-on frissítve (2026-11-25): a címkék „open” jegyzete helyett a megépült címkék; a felső korlát; a Global Apply; az R1/R3/R7 írók; az S4b „Open” helyett a megépült keresés. `cmp`-pel és greppel ellenőrizve. Memória: `project_version_vs_variant` frissítve.

**Jóslat vs. eredmény:** mind a hét lelet és az S4b a megjósolt tünettel lett piros. Nem láttam előre: a move-nál a CAS önmagában nem elég, mert a hívó tranzakciója a részleges köteget commitolná (ezért a savepoint); az S4b mellett a tengely-hiba is élt.

**Élesítés előkészítése (Robi: „R6-tal együtt”, 2026-11-25):**
- [x] R6 az élőn: 0 sor (lásd lent).
- [x] A main (6.134.0, AI label) bemergelve: `84da147`. Ütközés csak a `tasks/todo.md`-ben volt, mindkét szakasz megmaradt. A merge-elt fán: `tsc` 0 hiba; lint 0 hiba, 145 warning; `npm test` 132 fájl, 1250 teszt zöld (1243 + a main 7 AI-label tesztje).
- [x] Független review friss kontextussal (csak olvasott; a diff `claude/mc-version-bump-903097..8f7de56`, a `db-reads.md`, `security.md`, `ui.md` szerint). **Verdikt: OK with changes, blocker nincs.** R1–R5, R7, S4b és a címkék rendben; minden új teszt piros lenne a javítás visszavonásával (R5-re nincs teszt). Az 1. és 2. leletet a kódban magam is megnéztem: mindkettő áll.
  1. **should-fix**, `messages.ts` `moveMessages`: a köteg a kérés sorrendjében ír, nem id-sorrendben, ezért egy [9, 3] sorrendű move-köteg 40P01-gyel (500) deadlockolhat egy rekey-jel, egy Global léptetéssel, egy Global mentéssel vagy egy `mc_update_batch`-csel. Adat nem sérül (a Postgres az egyiket visszagörgeti), de a `rekey.ts` kommentje és az R7-teszt címe az ellenkezőjét állítja. Javítás: id-sorrendű `FOR UPDATE` a savepoint elején (vagy a `plan` id szerint), a válasz sorrendje marad. Testvér: `archiveMessages` (bemeneti sorrend, nincs CAS), régi.
  2. **should-fix, régi (`4008914`, 6.30.0)**: a rekey dimenzió-UPDATE-je (`rekey.ts`), az `updateTopic` és az `updateAudience` `version = expected` nélkül ír. Egy rekey (K1→K2) közben futó topic-PATCH visszaírhatja a `K1` kulcsot, és minden MC egy nem létező `K2`-re mutat, hibaüzenet nélkül. Nem ez a branch hozta, és nem is rontja.
  3. nit: `MessageEditor.tsx` `global: edit.globalEdit` testvér nélkül is átengedi az Apply-t a saját értéken („(Local)” szöveg, globális kérés, nincs változás); `&& siblingCount > 0` illene a szöveghez.
  4. nit, régi: az `mc_move_batch` leírása szerint „PMMID is preserved”, de a move újragenerálja.
  5. nit: nincs teszt az R5-re és az S4b archivált/`id` tie-breakjére; a `waitForLockWaiter` csak a `fileParallelism: false` miatt biztos.
- [x] **Az 1. lelet javítva** (Robi: „Igen, javítsd előbb”, 2026-11-25). A `moveMessages` UPDATE-jei id-sorrendben futnak (ezek veszik a sorzárat). A terv, ami a variánst osztja, és a válasz maradt a megadott sorrendben. Piros előbb: a `[copy2, primary]` köteg egy Global léptetés ellen `40P01 deadlock detected`-et dobott; most `version_conflict`, semmi nem mozdul, és a léptetés mindkét példányon ott van. Őrző, elsőre zöld: a variánsok (`a`, `b`) és a válasz sorrendje a megadott sorrend. A `rekey.ts` komment és az R7-teszt címe már név szerint sorolja az id-sorrendű írókat („every writer” helyett, mert az `archiveMessages` és a `deleteMessages` még a megadott sorrendben ír: régi testvér, nem javítva). Ellenőrzés: `tsc` 0 hiba; lint 0 hiba, 145 warning; `npm test` 132 fájl, 1252 teszt zöld.
- [ ] A 2. külön sessionben fut („Topic/audience writes: add CAS on the save counter”, ebből a branchből vágva). A 3–5. nit nincs javítva.

**Nyitott:**
- [x] **R6** — lefutott Robi go-jára (2026-11-25): 0 sor `version_no < 1`-gyel az élő DB-n, csak olvasó tranzakcióban.
- [x] ~~Élő Erste-léptetés előtt Robi lépése: AdForm teszt line item, két azonos `advert_id`-jű sor, az egyik inaktív.~~ nem kell (Robi, 2026-11-25): az AI label miatt új, 2027-es kreatív-sablon és új feedek jönnek, az Erste már most új, csökkentett 2027-es feedre áll át, így a régi feedben nem lesz élő verzióléptetés. 2027-ben az új kampánynevek miatt a feedet valószínűleg újra frissíteni kell, az januári feladat.
- [ ] A review „régi, de elérhetőbb” lelete, nem javítva: `getMessageByPmmid` `LIMIT 1` rendezés nélkül, archiváltat is talál.
- [ ] A review teszt-megjegyzése: a `waitForLockWaiter` bármely Lock-várakozót számol. Ma nem hamisít (a fájlok sorban futnak, és minden új interleave-teszt piros volt javítás előtt), de egy párhuzamos tesztfuttatás ugyanazon a DB-n üres zöldet adhatna; `pg_blocking_pids` szűkítené.
- [x] Merge a main-be + bump 6.135.0 (Robi: „commit merge és bump minor”, 2026-11-25), `package.json` + `CHANGELOG.md`. Push nincs.
- [ ] Push + deploy: Robi go-ja kell; előtte deploy-terv Codex + Chief Architect review-val.

**Verzió:** javaslat `6.134.0` → `6.135.0` (minor: új HTTP route, új MCP-tool, felhasználónak látható Naming-fül változás). A 6.134.0-t közben az AI label vitte el (élő mindkét tenanton). **Megemelve** (Robi: „bump minor”), `package.json` + `CHANGELOG.md`.

## 2026-11-25 — AI label az Erste HTML template-ben (`aiLabelWhite` / `aiLabelBlack`) (ÉPÜL, Robi: „lets go”)

Robi kérése: a Photoshop-mester `ERSTE_AI_Label` rétegének megfelelője a HTML bannerekben: jobb felül egy kör, benne „AI” ikon, 50% opacity. A láthatóságot és a színt a `template_variant_classes` kapcsolja. Felmérés: shared notes `ai-label-survey-2026-11-25.md`.
Döntések (Robi, 2026-11-25): **(b) inline SVG**; az osztálynév a **korong** színe: `aiLabelWhite` = fehér korong + fekete ikon (mint a PSD-ben), `aiLabelBlack` = fekete korong + fehér ikon; egyik sincs = nincs label. „lets go” = a felmérés ajánlásai: MC-szint (a meglévő mező), a nevek maradnak, az ütközést (frame, sticker) a preview dönti el, az AdForm DCO-másolat (Drive „AdForm FINAL 2026”) külön go.

**Megfigyelve (2026-11-25):** ma semmi nem rajzol AI labelt: sem a HTML/CSS (kerek csak a sticker és a frame), sem az `ERSTE_AI_badge.svg`/`.png` (csak az ikon, korong nélkül). A box `templates/html` mindkét tenanton byte-ra egyezik a repóval (md5), helyi módosítás nincs.

**Touches:** `templates/html` (index.html, main.css, template.json): template-tartalom, nem alkalmazáskód. Szomszédok: `render.ts` (a `{{template_variant_class}}` csere), `html5-bundle.ts` (`cleanBundle` horgonyai, a fájllista), `preview-shooter.ts` (a preloader leválását várja), `drafts.ts:168` (tagOptions-validáció), MessageEditor `TemplateTab` (chipek). Forrás: REBUILD_SPEC §3.12, §17.12 (Drive, 2026-09-06): a template fájlrendszeren él; AI labelről és a variant-class szókészletről nem szól. Szemantikai modell nincs, ami lefedné.
**Door:** kétirányú (`git revert`). Blast radius: minden Erste (és Telekom-oldali `html`) HTML render, de alapból `display:none`. Deploy, az AdForm DCO-template frissítése és feltöltése: nem része, külön go.
**Prediction:** osztály nélkül a 4 méret ugyanúgy néz ki, mint eddig. `aiLabelWhite`-tal fehér korong + fekete ikon jobb felül (29 px, felülről 15, jobbról 14 px), az egész 50%-on; `aiLabelBlack`-kel fordítva. A bundle fájllistája nem változik, a `cleanBundle` nem dob. A draft elfogadja az új tokeneket. Ismeretlen: ütközés a `topRoundedFrame` keret sarkával és a felső stickerrel.
**Seam:** `renderTemplate()` és `cleanBundle()` a valódi `templates/html`-en (`tests/unit/html5-bundle.test.ts` mellé), és `readTemplate().tagOptions`. Szemre: render 4 méret × {nincs, white, black}.

**Szeletek:**
- [x] **S0** Box-diff (egyezik), spec-olvasás, döntések.
- [x] **S1** Piros teszt előbb (6/6 piros), aztán: `template.json` +2 opció, `index.html` `#aiLabel` (megtisztított inline SVG: nincs `<style>`, `.st0`, `id`, `xmlns`), `main.css` szabályok.
- [x] **S2** Ellenőrzés: `npx tsc --noEmit`, lint, `npm test`; render 4 méret × 3 állapot + frame/sticker layoutok, képek Robinak.
- [ ] **S3** ~~(külön go) Deploy; a cél-MC-ken Global szerkesztéssel hozzáfűzés; `preview_generate`.~~ **Most nem (Robi, 2026-11-25): „most ne tegyük be az MC-kbe, csak a template legyen meg … és az update a választható template variantoknál”.** Ha később kell: hozzáfűzés, nem felülírás.
- [ ] **S4** (külön go, kifelé) Ugyanez a Drive „AdForm FINAL 2026” 4 mappájába + AdForm-feltöltés; DV360-bundle validátoron.

### Review (2026-11-25)

**Ami elkészült** (`claude/ai-label-survey-d6fe3a`, csak a `templates/html` + egy teszt):
- `template.json`: az `options` végén `aiLabelWhite, aiLabelBlack`. Így chipként választható a MessageEditor Template fülén, és a `list_templates` is kiadja; a draft-validáció elfogadja.
- `index.html`: `#aiLabel` a `#logoContainer` után, az `ERSTE_AI_badge.svg` 4 `path` + 1 `rect` eleme szkripttel, szó szerint átvéve (csak a `class="st0"` nélkül); nincs `<style>`, `id`, `xmlns`, URL.
- `main.css`: `#aiLabel` alapból `display:none`; 29 px korong, felülről 15, jobbról 14 px, `opacity:0.5`; az ikon `fill: currentColor`. `.aiLabelWhite` = fehér korong + fekete ikon, `.aiLabelBlack` = fekete korong + fehér ikon.
- `tests/unit/template-ai-label.test.ts`: 6 teszt (opciók, markup a `#adContainer`-ben, tiszta SVG, alap-elrejtés és PSD-méretek, színek, `cleanBundle` + változatlan bundle-fájllista). Előbb mind a 6 piros volt.

**Ellenőrzés:** `npx tsc --noEmit` 0 hiba. `npm run lint` 0 hiba, 145 warning (ugyanannyi, mint előtte). `npm test`: 126 fájl, 1173 teszt zöld (unit + integráció).
**Megfigyelve a böngészőben** (MC332a valódi tartalma, a valódi `renderTemplate`, 5 állapot × 4 méret, computed style): osztály nélkül `display:none`; `aiLabelWhite` = `rgb(255,255,255)` korong + `rgb(0,0,0)` ikon; `aiLabelBlack` fordítva; mind a 4 méretben 29×29, top 15, right 14, opacity 0.5; a preloader eltűnik, az osztályok visszakerülnek. Képek: shared notes `ai-label-renders-2026-11-25.png`, `ai-label-zoom-2026-11-25.png`.

**Jóslat vs. eredmény:** bejött minden mért pont. A jósolt ütközés megvan:
- `topRoundedFrame`: a keret sarokvonala a label alatt fut, és az 50% miatt átlátszik rajta (300x250, 640x360, 300x600; 970x250-en nem).
- MC332a 300x250: a sticker felső széle a label alá csúszik (az MC saját `customCss`-e: `#stickerContainer {right:20px}`).
Döntés Robié: maradjon, vagy a frame-es layoutban a label beljebb kerüljön (`.topRoundedFrame #aiLabel`).

**Nem része (Robi, 2026-11-25):** MC-k beállítása, deploy, az AdForm DCO-másolat (Drive „AdForm FINAL 2026”) és feltöltés. A box `templates/html` mindkét tenanton egyezett a repóval; egy deploy után a változás a rendereken, a preview-n és a bundle-ön él, a meglévő MC-ken látható változás nélkül.
**Verzió:** javaslat minor (új választható template-token, látható viselkedés). A pontos szám attól függ, mi landol előbb (a `mc-version-fixes` ág 6.134.0-t javasol). `package.json` és `CHANGELOG.md` érintetlen.

**Javítás (Robi, 2026-11-25: „a 300x250-en túl nagy … 24 px átmérőjű és közelebb a sarokhoz”):** `300x250.css` → `body #aiLabel` 24 px, felülről és jobbról 10 px (a 10 px az én választásom). Előbb piros teszt (+1, összesen 7). Böngészőben mérve: 300x250 = 24×24, 10/10; a többi méret változatlan, 29 px, 15/14. MC332a 300x250-en a label már nem ér a stickerhez.

## 2026-11-25 — 6.134.0 deploy (AI label az Erste `html` template-ben) (Robi: „merge push and deploy”)

**Touches:** csak a `templates/html` (`index.html`, `main.css`, `300x250.css`, `template.json`), amit a `render.ts` és a `templates.ts` hívásonként a lemezről olvas. A `src/` nem változott a `4942f28` óta (`git diff --quiet 4942f28 main -- src/`). Szomszédok és tesztvarratok: lásd a fenti „AI label” szakaszt (`renderTemplate()`, `cleanBundle()`, `readTemplate().tagOptions`). Forrás: REBUILD_SPEC §3.12 és §17.12 (Drive, 2026-09-06); a template-kód azóta változott, a spec elavult lehet, és az AI labelről nem szól. Szemantikai modell nincs.
**Door:** kétirányú. Blast radius: csak az **erste** `html`-renderjei (a checkout `templates/` mappája). A telekom a `TEMPLATES_ROOT=/var/www/mm6-telekom-templates` mappából olvas, és az a deploytól nem változik (lásd D0b). Egyik MC-n sincs `aiLabel*` osztály (Robi: most nem tesszük be). Kifelé semmi nem megy (nincs feed, nincs AdForm-feltöltés).
**Prediction:** a meglévő MC-k renderje pixelre ugyanaz. A Template fül chipjei között **csak az erste-n** jelenik meg az `aiLabelWhite` és az `aiLabelBlack`. `npm ci` nem fut, mert a lockfile nem változott, és a stamp mindkét tenanton egyezik vele.
**Ismert korlát:** a `topRoundedFrame` layoutban a keret sarka átlátszik a labelen. Ma ennek nincs hatása, mert egyik MC sem kapta meg az osztályt. A 300x250-es méret kisebb lett (`165d12b`). Az SZK MC-kből a rounded frame osztályt egy külön session veszi ki (`local_cc05f372-…`).

- [x] **D0** Planning review. v1 (`20261125-1825-mm6-6.134.0-deploy.md`): CA OK with changes, Codex Stop. Javítva v2-ben: a template-ek visszaállítása mindkét hibaágon, stamp-ellenőrzés, tenantonkénti kapu render-ellenőrzéssel, ez a szakasz.
- [x] **D1** Helyi ellenőrzés a commitolt fán. `tsc` 0 hiba. Lint: a main-en 0 hiba; mind a 264 hiba egy másik worktree-ben van (`.claude/worktrees/exciting-leakey-7043bd`). Tesztek: 1174/1174 zöld. A nem commitolt `tests/integration/api/request-body-limit.test.ts` 14 tesztje bukik; ez nem része a 6.134.0-nak.
- [x] **D2** Pixel-összevetés helyben. MC332a (id 34725, `animated fullSurfaceImage teal`), a valódi `renderTemplate`, a `4942f28` és a `4184b9b` template-jeivel, Chromiumban, 4 méretben: **0 eltérő pixel**, `#aiLabel` `display:none`. `aiLabelWhite`: korong `rgb(255,255,255)`, ikon `rgb(0,0,0)`. `aiLabelBlack`: fordítva. Mindkettő 0.5 opacity; 29×29 a 15/14 px-es saroktávolsággal, a 300x250-en 24×24 a 10/10-zel, az `#adContainer` sarkához mérve.
- [x] **D3** Pre-flight a B boxon (csak olvasás): lemez 61%, 2070 MB szabad memória, Node v24.22.3, mindkét HEAD `4942f28`, nincs követett módosítás, nincs `.next-old` vagy `.next-build`, a `mm6-deploy` egyezik a repóval, a `.mm6-lock-sha` egyezik a lockfile-lal (`7138f573…`).
- [x] **D0b** v2 review: CA OK with changes (`npx --no-install tsx`; a push ne vigye a két untracked fájlt), Codex Stop. A Stop oka: a telekom `.env`-je szerint `TEMPLATES_ROOT=/var/www/mm6-telekom-templates`, ami a checkouton kívül van (T4, 2026-09-12). **Megfigyelve a boxon:** a telekom template-jei ebben a külső mappában vannak, `aiLabel` nincs bennük, az ujjlenyomatuk `74b3c043…` (a `html/` fájljainak rendezett md5-je). Az erste-nél a `TEMPLATES_ROOT` nincs megadva, ezért a checkoutból olvas (`cwd /var/www/mm6-erste`). **Döntés:** a telekom template-jei érintetlenek maradnak, mert az AI label Erste-kérés. A telekom-deploy csak a verziót és a doksit viszi; a kapu ott annyi, hogy az ujjlenyomat ugyanaz marad. A pixel-összevetés egyetlen fixture-t bizonyít (MC332a, 4 méret, külső assetek blokkolva), nem minden MC-t.
- [x] **D0c** v3 review: Codex OK with changes (ez a checklist igazítva), CA OK with changes (az erste `templates/` dirty-checkje deploy előtt; a telekom ujjlenyomata közvetlenül a deploy előtt is; kimondva, hogy az erste render-checkje `.env` nélkül fut, mert ott nincs `TEMPLATES_ROOT`).
- [x] **D4** Push `6bb031b..a01bdf1` (kint maradt a két untracked fájl). A telekom ujjlenyomata a deploy előtt `74b3c043`. `mm6-deploy telekom` rc 0, 2026-11-25 17:32 UTC: nem futott `npm ci`, a szabad memória minimuma 1027 MB, a maint kb. 1 s. Kapu: HEAD `a01bdf1`, 6.134.0, a restart 1→2, `/login` 200 (a publikus is), `/_next/image` 404, nincs `.next-old`/`.next-build`, az error log nem változott (utolsó sora 02:11-es). Az ujjlenyomat utána is `74b3c043`, 0 `aiLabel`. Napló: `/root/mm6-rollback/d134-telekom-20261125-173222.log`.
- [x] **D5** Az erste `templates/` tiszta volt, a `TEMPLATES_ROOT` nincs megadva. `mm6-deploy erste` rc 0, 17:33 UTC: nem futott `npm ci`, a minimum 1317 MB, a maint kb. 1 s. Kapu: HEAD `a01bdf1`, 6.134.0, a restart 1→2, `/login` 200 (a publikus is), `/_next/image` 404, nincs maradék, az error log nem változott. A `templates/html` porcelain üres, és egyezik az `a01bdf1`-gyel. Render-check a boxon (`npx --no-install tsx`, `TEMPLATES_ROOT` nélkül): a `template.json`-ban mindkét opció ott van; 4 méret × {nincs, white, black} = 12/12, az `#aiLabel` megvan, az osztályok az `#adContainer`-en, a CSS-szabályok bent, a kis 300x250-ös szabály csak a 300x250-en. Napló: `/root/mm6-rollback/d134-erste-20261125-173313.log`.
**Élő:** 6.134.0 mindkét tenanton. Az AI label csak az erste-n választható; egyik MC sem kapta meg. Nyitott: az MC-k beállítása (hozzáfűzés), az AdForm DCO-másolat és a feltöltés (külön go), a rounded frame session Q1–Q4 (Robi).

**Rollback:**
- Elbukik a build: a `git pull` már lefutott, ezért az új template-ek a lemezen vannak, miközben a régi build szolgál ki. Visszaállítás: `git -C /var/www/mm6-<t> reset --hard 4942f28`, majd ellenőrzés: `git rev-parse --short HEAD` = `4942f28` és `git diff --quiet 4942f28 -- templates/html`.
- Nem jön fel az app: a maint fent marad. `rm -rf .next && mv .next-old .next`, `git reset --hard 4942f28`, `pm2 restart mm6-<t> --update-env`, a `/login` válasza 200, `mm6-maint off <t>`.
- Sikeres deploy után: `git revert -m 1 4184b9b`, `git revert 954ed81`, `git revert -m 1 874d4d0`, push, `mm6-deploy`.

## 2026-11-25 — Topic/audience írók: mentésszámláló-CAS (KÉSZ, 6.135.1, a main-be merge-ölve Robi go-jára; push és deploy Robi go-jára vár)

Forrás: a `claude/mc-version-fixes-9f2cb2` független review-ja (2026-11-25), should-fix (2). A hiba régi: `4008914`, 6.30.0, 2026-08-30. A `rekey.ts`-t ez az ág is szerkeszti, ezért a fix-ágról vágtam; **a fix-ág után merge-ölendő**.

**Megfigyelve (kódolvasás, 2026-11-25):** a `rekeyDimension` (`src/lib/entities/rekey.ts:319-348`), az `updateTopic` (`topics.ts:257-298`) és az `updateAudience` (`audiences.ts:281-325`) zár nélküli olvasáson nézi az If-Match-et, az UPDATE-ben pedig csak `client_id` + `id` van, `version = expected` nincs. Kibuggyanó eset: a PATCH beolvassa a K1 kulcsot v5-ön, a rekey közben K1→K2-t commitol és minden MC-t K2-re visz, a PATCH UPDATE-je `key = K1`-et ír vissza. Minden MC K2-re mutat, amilyen topic nincs, hiba nem jön. Két egyidejű rekey ugyanarra a sorra mindkettő átmegy, dupla audit-sorral és régi `before`-ral.

**Touches:** a topic és audience entitás írói (`src/lib/entities/topics.ts`, `audiences.ts`) és a rekey (`src/lib/entities/rekey.ts`). Szomszédok: a route-ok (`src/lib/entity-route.ts`: a `{ok:false, current}` és a `version_mismatch` már ma 409, nem változik), az MCP `topic_update` / `audience_update` / `topic_remove` / `audience_remove` (`mcp.ts:1405, 1442, 1544, 1581`), a UI 409-ága (DimensionGrid, HeaderDetailDialog). Szerződés: REBUILD_SPEC §4 (a 419. sor körül): „Write endpoints require `If-Match` … mismatch → 409 with current version + row”, §8.2 (1340. sor körül), és a 1735. sor körüli tesztszerződés: két írás ugyanazzal az If-Match-csel, „one returns 200, one returns 409”. A spec fájl a Drive-on 2026-11-25-ös; a rekey-t nem írja le (nincs rá találat), azt csak a kód (`rekey.ts` fejkommentje) dokumentálja. Szemantikai modell nincs, ami lefedné.
**Door:** kétirányú (`git revert`), csak kód: nincs migráció, nincs adatírás. Hatósugár: topic/audience PATCH, rekey, archive (S3 esetén). Ami eddig csendben felülírt, az most 409-et kap; ezt a UI és az MCP már kezeli.

**Mechanizmus (egy mondat):** a topic/audience sor If-Match-írója zár nélkül olvasott soron nézi a mentésszámlálót, aztán csak `id`-re írva UPDATE-el, így ami közben commitolt, azt felülírja, vagy az író a régen olvasott kulcson cselekszik tovább.
**Testvér, ugyanebből a mechanizmusból (Robi dönt, S3):** az `archiveTopic` / `archiveAudience` is CAS nélkül ír, és a kaszkádja a régen olvasott kulcsra megy (`messages.topic = current.key`). Archive és rekey átfedésekor a topic archiválódik, az MC-i viszont K2-n élve maradnak, hiba nélkül. A `deleteTopic` / `restoreTopic` (és az audience-párjuk) ugyanígy ír, de kárt nem tudok megnevezni (a delete K1-en hivatkozást keres, a restore csak `archived_at`-et ír), ezért azokat nem érintem.
**Nem fedi le, külön lelet:** egy MC létrehozása nem zárolja és nem lépteti a topic/audience sort. Ha a rekey kaszkádja vagy az `updateTopic` kulcs-újragenerálása (0 MC-nél) alatt születik egy MC a régi kulcson, az árva lesz. Ez táblák közötti verseny, a CAS nem fogja; nem építem.

**Jóslat:** a három UPDATE-be (S3-mal öt) `version = expectedVersion` kerül. Ha nem jön vissza sor: újraolvasás, és `version_mismatch` / `{ok:false, current}` a friss sorral → a route-on 409 (ha közben törölték: 404). A rekey-ben a dimenzió-UPDATE a tranzakció első írása; ha nem jön vissza sor, a tranzakció semmit nem írt, a kaszkád el sem indul, és a függvény 409-et ad. Ami nem változik: a sikeres utak, a route-ok, az MCP-szöveg, a meglévő tesztek. Ismeretlen: semmi, amit előre látnék.
**Seam:** az entitás-függvények (`rekeyDimension`, `updateTopic`, `updateAudience`, S3-nál `archiveTopic`/`archiveAudience`). A route-réteg nem változik, a 409-leképezést a meglévő route-tesztek fedik.

### Szeletek
- [x] **S1 Piros interleave-tesztek** (`tests/integration/api/dimension-write-races.test.ts`). A `holdRowLock` ma csak `messages` sort zárol: kap egy opcionális táblanév-paramétert (`messages` | `topics` | `audiences`), a meglévő hívások változatlanok. Tesztek: (a) topic PATCH vs rekey: a PATCH 409-et kap a rekey utáni sorral, a topic kulcsa K2 marad, minden MC K2-re mutat; (b) ugyanez audience-re; (c) két rekey egyszerre: a második `version_mismatch`, egy topic-audit-sor, MC-nként egy audit-sor és egy `version`-lépés. Az elvárt kulcs a minta kézi kiértékelése (`{{product}}_{{tag1}}_{{tag4}}` → `SZA_beerste_120e`), nem a kód számolja.
- [x] **S2 Javítás:** CAS a három UPDATE-ben, a fenti visszatérési szerződéssel.
- [x] **S3 (Robi: „mehet az S3-al”, a szülő-session továbbította) Testvér:** CAS az `archiveTopic` / `archiveAudience` UPDATE-jében; piros teszt előbb: archive vs rekey → ma a topic archivált, az MC-k élnek.
- [x] **S4 Ellenőrzés:** `npx tsc --noEmit`, `npm run lint`, `npm test` (`docker start mm6-test-pg`); review-szakasz; patch bump-javaslat; commit.

**Planning review:** nem kell (nincs új réteg, séma, auth vagy deploy); kétirányú, kis hatósugár → a diffet magam nézem át a terv ellen.

### Review (2026-11-25)

**Ami elkészült** (commit `6a94bd9`, a main-re rebase-elve; nincs push, merge, bump vagy deploy):
- `updateTopic`, `updateAudience`, `archiveTopic`, `archiveAudience` és a `rekeyDimension` dimenzió-UPDATE-je: a WHERE-ben `version = expectedVersion`. Ha nem jön vissza sor, a friss sorral válaszol (`{ok:false, current}`, illetve `version_mismatch`), ami a route-on 409, törölt sornál 404. A route-ok nem változtak.
- A rekey-ben a dimenzió-UPDATE a tranzakció első írása: ha nem talál sort, semmi nem íródott, és a kaszkád el sem indul.
- `tests/helpers/row-lock.ts`: a `holdRowLock` `topics` és `audiences` sort is zárolhat (opcionális második paraméter, alapérték `messages`).
- Új tesztfájl: `tests/integration/api/dimension-write-races.test.ts`, 5 teszt: topic PATCH vs rekey, audience PATCH vs rekey, két rekey, topic archive vs rekey, audience archive vs rekey.

**Ellenőrzés (a rebase-elt fán):** `npx tsc --noEmit` 0 hiba. `npm run lint` 0 hiba, 145 warning (ugyanennyi, mint a fix-ágon; a módosított fájlokban 0). `npm test` 133 fájl, 1257 teszt zöld. Az 5 új teszt a javítás előtt piros volt, mind az `expect(res.ok).toBe(false)` soron: a késve érkező író átment.

**Jóslat vs. eredmény:** bejött. A PATCH 409-et kap, a kulcs K2 marad, minden MC-nek van topicja/audience-e. A második rekey `version_mismatch`, egy topic-audit-sor marad, MC-nként egy audit-sor és egy `version`-lépés. Az archive 409, és az újrapróbálás a K2-n lévő 2 MC-t is archiválja. Előre nem láttam, de kódváltozást nem igényelt: a kulcsot író utak közül csak a reorder nem lépteti a `version`-t. Az `orderIndex` bemenete a kulcsmintának, ezért a CAS a reorder-versenyt nem fogja. Ennek legrosszabb eredménye egy „stale” kulcs, amit a rekey jelez, adatvesztés nincs.

**Önellenőrzés a terv ellen (kétirányú ajtó, kis hatósugár):** a diff a tervezett öt UPDATE, a helper és a tesztfájl, semmi más. A delete és a restore szándékosan érintetlen (kár nem nevezhető meg).

**Nyitott (nem ebben a szeletben):**
- [ ] **Ugyanez a mechanizmus más entitásokban** (számolva, nem javítva): az `assets.ts` (3 If-Match-ellenőrzés, 0 CAS), a `creatives.ts` (3/0), a `prodlist.ts` (1/0), a `text-formatting.ts` (3/0), és a `messages.ts` maradék írói (8 ellenőrzés, ebből a fix-ág az `updateMessage`-et, a léptetést és a move-ot védi). A testvér-hiba mindegyiknél ugyanaz, mint a messages S1b-nél: két mentés ugyanazzal az If-Match-csel mindkettő átmegy, a későbbi csendben felülír. Saját szelet, Robi dönt.
- [ ] **Táblák közötti verseny** (lásd fent): egy MC létrehozása nem zárolja a topic/audience sort, ezért a rekey kaszkádja vagy a 0-MC-s kulcs-újragenerálás alatt született MC árva lehet.
- [ ] **A lecke helye (Robi dönt):** ez a második kör ugyanebből (messages: S1b/R1, most topic/audience). Javaslat, ebben a sorrendben: (1) egy teszt vagy lint-szabály, ami minden `expectedVersion`-t kapó entitás-függvény UPDATE-jében megköveteli a `version = expected` predikátumot; (2) ha az nem megy, egy sor a `db-reads.md` mellé egy írás-standardba: „If-Match-író: a WHERE-ben `version = expected`, ha nincs visszatérő sor, akkor 409 a friss sorral”.

**Verzió:** `6.135.1` (patch), Robi go-jára (2026-11-25: „Igen, merge + 6.135.1”): `package.json` kézzel, `CHANGELOG.md` „Fixed”, a lockfile érintetlen. A main-be merge-ölve; push és deploy nincs, az Robi go-ja.

## 2026-11-25 — 6.135.1 deploy (MC released version + topic/audience CAS) (ÉLŐ mindkét tenanton; Robi: „mehet most egy deploy”, „mehet egyből a deploy”)

**Ami kimegy** (élő: `a01bdf1` = 6.134.0 mindkét tenanton): a `02958d3` (6.135.0, MC released version, R1–R7, S4b, move id-sorrend) és az `523bb2c` (6.135.1, topic/audience CAS) merge. Csak `src/`, tesztek, docs: nincs migráció, a lockfile változatlan (`npm ci` nem fut), a `templates/`, a `next.config` és a `deploy/` változatlan.
**Touches:** a két fenti szakasz („MC verzió …”, „Topic/audience írók …”); onnan a Touches, a spec-hivatkozások és a review-k.
**Door:** a deploy kétirányú (`git revert`). Egy élő kártya léptetése egyirányú adatművelet: élő Erste-léptetés előtt Robi lépése lett volna az AdForm teszt line item; Robi szerint nem kell (új, csökkentett 2027-es feed, lásd fent).
**Planning review:** kihagyva, Robi döntése („skippeljük a review-t most!!”, 2026-11-25). A kódot két független diff-review látta (OK with changes, a leletek javítva).
**Jóslat:** a sikeres utak változatlanok; a Naming fülön megjelenik a „Released version” és a „Saved version”; az új `POST /api/messages/[id]/version` session nélkül 401. Az R6 0 sort adott, ezért a `generatePmmid` nem dob régi sorokra.

### Lépések
- [x] D1 pre-flight (csak olvasva, Box B): mindkét HEAD `a01bdf1`, 0 tracked módosítás, `templates/` tiszta; stamp = lockfile sha (`7138f573…`); a telepített `mm6-deploy`/`mm6-maint` azonos a repóéval; / 61%, 2347 MB elérhető; pm2 restarts 2/2; error.log 6/9 sor; telekom külső sablon-fingerprint `74b3c043`.
- [x] D2 push `main` (`3480889`). Helyben a main HEAD-en: `tsc` 0 hiba; lint 0 hiba, 145 warning; `npm test` 133 fájl, 1257 teszt zöld (a nem a miénk, untracked `request-body-limit.test.ts` kizárva).
- [x] D3 `mm6-deploy telekom` (20:04–20:06 UTC): rc 0, `npm ci` nem futott, min. 1022 MB elérhető, maint ~1 s. Kapu: HEAD `3480889`, 6.135.1, pm2 online, restarts 2→3, `/login` 200, `POST /api/messages/1/version` session nélkül 401, `/_next/image` 404, error.log 6 sor (változatlan), nincs `.next-old`/`.next-build`, 0 tracked módosítás, külső sablon-fingerprint `74b3c043` (változatlan). Share oldalt nem kértem le (view countot írna; ez a kiadás nem érinti).
- [x] D4 `mm6-deploy erste` (20:06–20:08 UTC; előtte `templates/` tiszta, 0 tracked módosítás): rc 0, `npm ci` nem futott, min. 879 MB elérhető, maint ~1 s. Kapu: HEAD `3480889`, 6.135.1, pm2 online, restarts 2→3, `/login` 200, az új route 401, `/_next/image` 404, error.log 9 sor (változatlan), nincs `.next-old`/`.next-build`, `templates/` = `a01bdf1`. A telekom `/login` utána is 200.

**Élő:** 6.135.1 (`3480889`) mindkét tenanton, 2026-11-25 20:06 UTC (telekom) / 20:08 UTC (erste). Deploy-logok: `/root/mm6-rollback/d1351-<tenant>-*.log`. Az AdForm teszt line item nem kell (Robi, 2026-11-25: az Erste új, csökkentett 2027-es feedre áll át). Nincs nyitott pont.

**Rollback:** elbukó build → `git -C /var/www/mm6-<t> reset --hard a01bdf1`. Nem jön fel → maint marad, `.next-old` vissza, ugyanez a reset, `pm2 restart`, `/login` 200, maint off. Siker után → `git revert -m 1 523bb2c`, `git revert -m 1 02958d3`, push, deploy.

## 2026-11-25 — Naming fül: a kiadott verzió a mentéssel megy, nincs Apply (KÉSZ, 6.136.0, a main-be merge-ölve Robi go-jára; push és deploy Robi go-jára vár; branch `claude/naming-version-save`, a main `27a935d`-ből)

Robi visszajelzése az élő 6.135.1-en (MC332a, Global bekapcsolva), az mm6-status session továbbította: „ez az apply button it faszság, hát van auto save-ünk vagy save buttonunk annak kéne felvenni ezt a változást is ugyanakkor a save version meg egy nem editálható input box kéne legyen!”

**Touches:**
- A `MessageEditor.tsx` mentési útja: autosave 400 ms-os debounce-szal, Save, Cancel, ütközés és Reload.
- A `NamingTab` és a `VersionField`.
- A `src/lib/version-apply.ts` döntési modul.
- Szomszédok, változatlanul: `PATCH /api/messages/[id]` (`?propagate=siblings`) és `POST /api/messages/[id]/version` (If-Match = mentett verzió). A szerver nem változik.
- Forrás: REBUILD_SPEC §21 (Drive, 2026-11-25 15:28). Az 1–2. pont szerint saját Apply gomb van, és „Apply waits while edits are unsaved”. Ez a szerződés most változik (Robi döntése); a spec a végén frissül.
- Szemantikai modell nincs, ami lefedné.

**Ami marad:**
- A `versionNo` nincs a PATCH-ben és a `WRITABLE_FIELDS`-ben, így a History-visszaállítás nem mozdítja.
- D3: nincs automatikus léptetés; csak a mező szerkesztése változtat rajta.
- A hatókört a fejléc Global/Local kapcsolója adja.

**Door:** kétirányú (`git revert`), csak kliens. Blast radius: a MessageEditor minden mentése (autosave és Save, minden kártyán), mert a mentés útja közös. Ezért a tesztnek azt is bizonyítania kell, hogy verzió nélkül a mentés pontosan ugyanaz a PATCH, mint ma.

**Döntések Robinak (ajánlott válaszokkal):**
- **K1 — mikor lesz függő a beírt érték.** A beírt kiadott verzió a mezőből kilépéskor (blur) vagy Enterre lesz függő változás, gépelés közben nem; így az „1”, „12” nem két PMMID-újraépítés.
  - Utána az autosave viszi (400 ms), kikapcsolt autosave mellett a Save gomb.
  - A Cancel eldobja, az Esc visszaállítja a mezőt.
  - Ajánlott: igen.
- **K2 — sorrend.** Egy szerializált mentésen belül előbb a PATCH (a tartalom) megy, aztán a verzió-POST. A POST If-Match-e a PATCH válaszának mentett verziója.
  - Ha a PATCH átment, de a POST 409-et kap: a tartalom mentve marad, a szerkesztő a mai ütközés-állapotba lép (Reload).
  - Ajánlott: igen, mert a PMMID-et újraépítő lépés így csak a már bent lévő tartalomra fut.
- **K3 — Global a saját értéken.** Globalnál a nyitott példány saját értéke nem lesz függő változás: ami a mezőben nem változott, az nem küld semmit (D3).
  - Ezzel megszűnik az R4 Apply-kivétele, vagyis az, hogy egy kattintással a többi példányt a nyitottéra igazítsuk. Az eltérő példányt a saját értékéről lehet átállítani.
  - Ajánlott: igen.
- **K4 — csak olvasható mezők.** A Saved version `disabled` mező lesz, ugyanazzal a mintával, mint az Audience key és a Topic key: `text-slate-500`, `disabled:cursor-not-allowed`, nem fókuszálható.
  - Testvér ugyanazzal a hibával: az **MC Number** és a **Variant** is `readOnly` + világos osztályok, így sötét témában fókusszal ugyanúgy szerkeszthetőnek látszik.
  - Ajánlott: mindhárom kapja meg.
- **K5 — verzió.** Felhasználónak látható viselkedés-változás, ezért a heurisztika szerint minor (`6.135.1` → `6.136.0`). Javaslat: minor `6.136.0`; a másik lehetőség a patch `6.135.2`. Robi dönt.

**Prediction:**
- Nincs Apply gomb.
- 12-t beírva és kilépve, autosave mellett ~400 ms múlva egy `POST …/version` megy, Global/Local szerint; ha a tartalom is változott, előtte egy PATCH.
- Autosave nélkül „Unsaved” látszik, és a Save küldi.
- Gépelés közben nincs kérés.
- Ami nem változik: verzió nélkül ugyanaz a PATCH (URL, If-Match, body); a szerver, a route-ok és az MCP; a History-visszaállítás.
- Mi mutatja: a seam unit-tesztjei (lent). Böngészőben csak nézni lehet, mert a `dev:erste` az élő DB, és mentés ott nincs; ehhez is Robi go-ja kell.
- Ismeretlen: hogyan néz ki a `disabled` mező sötét témában (`html.dark .bg-slate-50` → `--surface-alt`); ez csak böngészőben látszik.

**Seam:** `src/lib/version-apply.ts`, tisztán, DOM nélkül, mert komponens-harness nincs.
- `versionCommit({ raw, current })`: mit tesz a blur/Enter (függő érték, semmi, vagy érvénytelen).
- `saveEditorChanges({ snapshot, payload, versionNo, global, fetch })`: a mentés kérései sorrendben, befecskendezett `fetch`-csel.
- Teszt: `tests/unit/version-apply.test.ts`. Elvárt értékek a szerződésből:
  - verzió nélkül pontosan egy PATCH, a mai alakban;
  - PATCH előbb, és a POST If-Match-e a PATCH válaszának `version`-je;
  - tartalom nélkül csak a POST, a pillanatkép If-Match-ével;
  - Global → `?propagate=siblings` és `scope: "global"`;
  - 409 a második lépésben → a PATCH sora + ütközés.

**Szeletek:**
- [x] **N1** Piros unit-tesztek előbb, aztán a két függvény (`version-apply.ts`). A már nem használt `busy`/`unsaved` blokk-okok kikerülnek.
- [x] **N2** `MessageEditor.tsx` (N1 után):
  - a függő kiadott verzió a szerkesztő állapotában él: része az `isDirty`-nek, és a kártyaváltás, a Cancel és a Reload törli;
  - a `VersionField` blur/Enter-re függővé teszi az értéket, Esc-re visszaáll;
  - az autosave és a Save a `saveEditorChanges`-en át megy;
  - az Apply gomb és a külön `setVersion` mutáció kikerül;
  - a hint: „Saved with the card (Autosave or Save)”.
- [x] **N3** K4: a Saved version (és ha Robi igent mond, az MC Number és a Variant) `disabled` mintára vált. `component-inventory.md` frissítése: a `__version-apply` kikerül; a `form-field--readonly` sorát jelzem, mert sehol nincs a kódban. N1-től független.
- [x] **N4** Lezárás:
  - `tsc`, lint, `npm test`;
  - spec §21 1–2. pont a Drive-on (`cat >` + `cmp`);
  - a `mcp.ts:1723` komment („the Naming tab's Apply”);
  - review-szakasz és bump-javaslat.
  - Deploy csak Robi go-jára.

### Review — Naming fül, kiadott verzió a mentéssel (2026-11-25, branch `claude/naming-version-save`)

**Ami elkészült:**
- `src/lib/version-apply.ts`:
  - `versionCommit({ raw, current })`: függő érték, semmi (a példány saját értéke, Globalon is: K3), vagy érvénytelen;
  - `saveEditorChanges(...)`: előbb a PATCH (`versionNo` sosem benne), aztán a verzió-POST a PATCH válaszának mentett verziójával (K2). Ami átment, az a `written`-ben van; 409 a második lépésen → a tartalom mentve, plusz ütközés.
  - Kikerült: `versionApplyBlock` és a szövegei (csak az Apply használta).
  - Eltérés a tervtől: a `saveEditorChanges` `snapshot` helyett `id` + `expectedVersion`-t kap. Ugyanaz a tartalom, a teszt így a szerződés két számát nézi.
- `MessageEditor.tsx`:
  - `pendingVersionNo` a szerkesztő állapotában; része az `isDirty`-nek. A kártyaváltás, a Cancel és a Reload törli; a Cancel és a Reload a mezőt is újraindítja.
  - Az autosave és a Save ugyanazon a `save` mutáción megy, a `saveEditorChanges`-en át; a külön `setVersion` mutáció és az Apply gomb kikerült.
  - `VersionField`: kilépéskor (blur) vagy Enterre lesz függő az érték; az Esc visszaállítja a tárolt értékre, és csak akkor nem zárja be a szerkesztőt, ha volt mit visszaállítani. A hint: „Saved with the card (Autosave or Save) on …”.
- N3: a Saved version, az MC Number és a Variant `disabled`, az Audience key mintájára (`text-slate-500`, `disabled:cursor-not-allowed`). A Trafficking tab `readOnly` mezői maradnak, mert azokat másolják.
- Spec §21 1–2. pont a Drive-on frissítve (`cat >` + `cmp` OK, a fejléc „not deployed yet” → „live since 6.135.0”). `mcp.ts` komment, `McpTab.tsx` mondata, `component-inventory.md` három sora.

**Két dolog a terven felül, a hibák ellen:**
- **Kikapcsolt autosave mellett a mező gépelés közben is függővé teszi az értéket.** Különben, ha csak a verzió változott, a Save gomb a blurig tiltva marad, és a tiltott gombra kattintás nem biztos, hogy blurt ad. Itt gépelés közben nem megy kérés, így a K1 oka (PMMID-újraépítés minden billentyűre) nem áll fenn.
- **Archivált kártyán a mező `disabled`, szöveggel.** A szerver archivált kártyán elutasítja a verziót (400). Az autosave hiba után újra küld, így a mező ~400 ms-onként küldte volna ugyanazt a POST-ot. Teszt nincs rá (nincs komponens-harness), csak böngészőben látszik.

**Ellenőrzés:**
- `tsc` 0 hiba.
- lint 0 hiba; a `MessageEditor.tsx` 20 warningja ugyanaz, mint a main-en (szabályonként egyezik).
- `npm test`: 133 fájl / 1268 zöld. Ez a futás az archivált-mező, a McpTab és az `mcp.ts`-komment előtt indult; azok render- és szövegváltozások, utánuk a tsc és a lint újra tiszta.
- Az új unit-tesztek pirosak voltak, mielőtt a kód megvolt. A fetch-hívás tesztje a régi hívásformán „Illegal invocation”-nel piros: `o.fetch(...)` a böngészőben `this = o`-val hívta volna a fetch-et.

**Összevetés a jóslattal:**
- Egyezik: nincs Apply; verzió nélkül pontosan ugyanaz a PATCH (URL, If-Match, body; teszt); tartalom + verzió → PATCH, majd POST a PATCH `version`-jével; Global → `?propagate=siblings` és `scope: "global"`.
- Nem láttam: böngészőben semmit, mert a `dev:erste` az élő DB, és Robi go-ja kell hozzá. Nyitott, csak böngészőben dönthető el: a `disabled` mezők sötét témában (a sima `bg-slate-50` osztályt a dark remap eléri); a fókuszvesztés, amikor egy verzió-mentés landol, és a mező újraindul (a régi Apply után is így volt).

**Régi testvér, nem javítva:** az autosave hiba után végtelenül újrapróbál (a `saveState.kind` váltása újra élesíti a debounce-t). Tartalom-PATCH-nél is így van, ha a szerver tartósan 400-at ad. Az archivált esetet a `disabled` mező zárja le; a mechanizmus külön feladat.

**Bump-javaslat (K5):** minor `6.135.1` → `6.136.0` (felhasználónak látható viselkedés-változás a Naming fülön); a másik lehetőség a patch `6.135.2`. Robi dönt. Merge, push, deploy Robi go-jára.

**Verzió:** Robi: „Minor 6.136.0”. Közben a main-re a 6.135.2 (If-Match CAS, 3. kör) került, ezért `6.135.2` → `6.136.0`. A main a branchbe merge-ölve (`6699422`, ütközés csak a todo két hozzáfűzött szakaszán, mindkettő megmaradt). A merge-elt fán a tsc tiszta, a lint 0 hiba / 145 warning. `package.json` és `CHANGELOG.md` frissítve, a main-be `--no-ff` merge-dzsel. Push és deploy nincs.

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


## 2026-11-25 — MessageEditor: hiba után az autosave nem küldi újra ugyanazt a mentést (KÉSZ, 6.137.0; Robi: „Igen, mehet”, K1–K3 az ajánlás szerint; „mehet minor deploy”; branch `claude/confident-benz-f82398`, a main `9b3524f`-re rebase-elve)

**A hiba, kódolvasásból (böngészőben nem láttam):** a 400 ms-os autosave effekt (`src/app/(app)/matrix/MessageEditor.tsx`) függőségei között ott a `saveState.kind` és a `save.isPending`. Egy sikertelen mentés `{ kind: "error" }`-t állít, és az `isPending` visszaesik. Az effekt újrafut, a draft még mindig eltér a snapshot-tól, ezért „saving”-et állít, és 400 ms múlva ugyanazt a mentést küldi el. Tartós elutasításnál (400 a content PATCH-en, 404 egy törölt kártyán, 400 a verzió-POST-on) ez kb. 400 ms + RTT-nként ismétlődik, amíg a szerkesztő nyitva van. A „Save failed” csak villan, utána újra „Saving…” látszik. Ma csak a `conflict` állítja meg. A hurok régebbi a `claude/naming-version-save` ágnál: a main-en is megvan a content PATCH-re.

**Mechanizmus egy mondatban:** az effekt a mentés lezárultakor újraélesít, ha a payload piszkos, és nem különbözteti meg a „mentés közben gépelt” változást attól, hogy „ez a mentés már elbukott”.

**Touches:**
- Komponens: MessageEditor, mentési út (autosave effekt, `handleWriteError`, `SaveState`).
- Forrás: REBUILD_SPEC §6.3 „Save semantics” (Drive, `mm6-docs/REBUILD_SPEC.md`, a fájl dátuma 2026-11-25). A spec szerint Autosave ON = 400 ms-os debounce PATCH, a `SaveIndicator` sorrendje saving… → Saved ✓ → Save failed ✕ (a szerver hibája a title-ben). A 409 terminális, csak Reload, mert „egy auto-retry” legyőzi az optimista zárat (§6.3, §8.2). §6.3 fejléc: Save és Cancel csak Autosave OFF mellett látszik.
- **Nincs a dokumentumokban:** hogy hiba után mit tegyen az autosave. Ez új szabály, Robi dönt (K3).
- Szomszédok, változatlanul: `saveEditorChanges` (`src/lib/version-apply.ts`: PATCH, utána a verzió-POST egy mentésben), a `saveInFlightRef` sorosítás, a stale-tab detektálás (csak idle-ben fut), a szerver.
- Szemantikai modell nincs, ami lefedné.
- Testvérek, amiket megnéztem, és **nem** ilyenek: `MediaEntityDialog`, `HeaderDetailDialog` (az effekt deps-e `[draft, snapshot, autoSave]`, hibára nem fut újra, vagyis ott már ma a kívánt viselkedés van), `useRowAutosave` (eseményre ment, nincs effekt), `TextFormattingRuleRow` (hibánál nem csinál semmit, más hiba, lásd lent).

**A szabály (a feladatból; Robi jóváhagyja):** hiba után az autosave addig vár, amíg a felhasználó változtat valamit (a draftot vagy a függő kiadott verziót), vagy megnyomja a Save-et. Ugyanazt a változatlan mentést nem küldi újra. „Változtat” = a draft mezői vagy a függő verzió értékre eltérnek attól, amit az elbukott mentés küldött (nem objektum-azonosság).

**Door:** kétirányú (`git revert`), csak kliens. Blast radius: a MessageEditor autosave-je minden kártyán, minden tenanton. Séma, route és adat nem változik.

**Prediction:**
- Változik: tartós hibánál egy kérés megy ki, utána „Save failed” marad, amíg a felhasználó nem változtat, vagy nem nyom Save-et. Egy új változtatás pontosan egy új próbát indít.
- Részleges mentés (a PATCH átment, a verzió-POST elbukott): a tartalom mentve marad, a verzió-POST nem ismétlődik, amíg nincs új változtatás.
- **Mellékhatás:** egy átmeneti hálózati hiba ma „magától gyógyul”, mert a hurok újraküldi. A javítás után nem: „Save failed” marad, és Autosave ON mellett nincs Save gomb, tehát gépelni kell, vagy Autosave ki → Save (K2).
- Nem változik: 409 → conflict, csak Reload; a sikeres mentés; a mentés közben gépelt változás a mentés után kimegy; Autosave OFF; a navigáció, a Cancel és a Reload idle-be tesz.
- Ellenőrzés: unit-teszt (`tests/unit/version-apply.test.ts`). Ismeretlen: a React-ütemezés (az `isPending` és a `saveState` egy renderbe kerül-e). Komponens-harness nincs: a vitest „components” projektje jsdom-mal be van állítva, de nincs `tests/components/` és nincs testing-library. A döntés ettől független, mert állapotmentes függvény.

**Seam:** új tiszta függvény a `src/lib/version-apply.ts`-ben, a `saveEditorChanges` mellett: `autosaveDue({ autoSave, state, failed, draft, payload, versionNo }) → boolean`. A `failed` az elbukott mentés bemenete (`{ draft, versionNo }`, amit a mutáció kapott), a `SaveState` error-ágában tárolva. Az effekt csak ezt kérdezi.

Tesztesetek, a szabályból:
1. nincs változás (üres payload, nincs függő verzió) → nem
2. van változás, idle, Autosave ON → igen
3. Autosave OFF → nem
4. conflict → nem, akkor sem, ha változott valami
5. **error, a draft és a verzió ugyanaz, mint az elbukott mentésé → nem** (a hurok)
6. error, a draft egy mezője eltér az elbukottétól → igen
7. error, csak a függő verzió tér el → igen
8. error részleges mentés után (a payload már üres, a függő verzió ugyanaz) → nem
9. saved vagy saving, és van változás (mentés közben gépelt) → igen

**Szeletek:**
- [x] **S1 Kiemelés, viselkedés-változás nélkül:** a mai döntés (`conflict` → nem; Autosave OFF → nem; üres payload és nincs függő verzió → nem; különben igen) az `autosaveDue`-ba; az effekt ezt hívja. A fenti tesztek a szabályból: az 5. és a 8. itt **piros**. Ez a hiba parancsa: `npx vitest run tests/unit/version-apply.test.ts`.
- [x] **S2 Javítás:** az `autosaveDue` a `failed`-del összevet; a `SaveState` error-ága megkapja az elbukott mentést; a `handleWriteError` a mutáció változóit is kapja (`onError(e, change)` és az `onSuccess` `!result.ok` ága). Az effekt deps-ébe az elbukott mentés objektuma kerül (stabil azonosság), nem a teljes `saveState`, különben az effekt saját „saving” állítása render-hurkot csinálna. Zöld.
- [x] **S3 (K2 = igen):** a Save gomb hibaállapotban Autosave ON mellett is látszik (`~/.agents/standards/ui.md` előtte).
- [ ] **S4:** tsc, lint, `npm test` (integráció: `docker start mm6-test-pg`); a §6.3 „Save semantics” egy sora a Drive-on (K3 után); review-szakasz; patch bump-javaslat.

**Döntések Robinak (ajánlott válaszokkal):**
- **K1 — alap.** A javítás a `claude/naming-version-save` ágon (`d00bd5a`, 6.136.0) átírt effektet érinti; a main-ről vágva ütközne. Ajánlott: erre építek, és ha az ág bekerül a main-be, rebase a main-re (triviális). A másik lehetőség: várok a merge-re.
- **K2 — Save gomb hibánál.** Autosave ON mellett nincs Save gomb, így „Save-et nyom” csak Autosave OFF mellett lehetséges, és egy hálózati hibánál gépelni kell. Ajánlott: hibaállapotban a Save gomb Autosave ON mellett is látszik (egy feltétel a fejlécben, plusz a spec-sor). A másik lehetőség: csak a hurok megy ki, a gomb marad.
- **K3 — spec.** Az új szabály egy sorban bekerül a §6.3 „Save semantics”-be a Drive-on. Ajánlott: igen.

Planning review nem kell (kliens-javítás, nincs séma, auth, deploy vagy dependency).

### Review (2026-11-25)

**Ami elkészült** (`claude/confident-benz-f82398`; nincs bump, merge, push vagy deploy):
- `autosaveDue` + `SaveAttempt` (`src/lib/version-apply.ts`): Autosave OFF → nem; conflict → nem; hiba után csak akkor, ha a draft vagy a függő kiadott verzió értékre eltér attól, amit az elbukott mentés küldött; különben akkor, ha van mit menteni.
- `MessageEditor.tsx`: a `SaveState` error-ága `failed`-et visz (a mutáció bemenete: draft + versionNo); a `handleWriteError` a mutáció változóit is kapja; az effekt az `autosaveDue`-t kérdezi, a deps-ben a `failedSave` (stabil azonosság), nem a teljes `saveState`.
- K2: a Save gomb hibaállapotban Autosave ON mellett is látszik (meglévő `toolbar-btn--primary`, új blokknév nincs). A Cancel marad csak Autosave OFF mellett.
- K3: REBUILD_SPEC §6.3 a Drive-on: új „Failed save — no automatic resend” sor a Save semantics alatt, és a fejléc-leírásban a Save-feltétel (2026-11-25, `cmp`-pel ellenőrizve).

**Ellenőrzés:** `npx tsc --noEmit` 0 hiba. `npm run lint` 0 hiba, 145 warning (mint a main-en); a `MessageEditor.tsx` 20 warningja szabályra és üzenetre azonos a HEAD-ével. `tests/unit/version-apply.test.ts` 46/46 zöld; az új 13 tesztből a javítás előtt 3 volt piros (hiba után ugyanaz a mentés; részleges mentés utáni verzió; ismeretlen elbukott mentés). A teljes `npm test` (a `b3397c6` fáján, `mm6-test-pg`-vel): 134 fájl, 1291 teszt zöld.
**Böngészős próba: nem volt** (a `dev:erste` az élő DB-t írná). A komponenst csak a typecheck, a lint és a tiszta függvény unit-tesztje látta.

**Jóslat vs. eredmény:** bejött: a döntés tisztán kiemelhető, a mai viselkedés a kiemelés után változatlan (a 10 nem-hibaági teszt elsőre zöld). Nem láttam előre: a teljes `saveState` deps-be tétele render-hurkot okozna, mert az effekt minden futáskor új „saving” objektumot állít; ezért kell a külön `failedSave`.

**Maradék, nem javítva:**
- [ ] Szűk ablak (előtte is megvolt): ha a mentés lezárulta és a React-render közé épp beesik egy korábban élesített 400 ms-os időzítő, egyszer még kimehet ugyanaz a mentés. Hurkot nem okoz: utána a hibaállapot megállítja.
- [ ] Hibaállapotban a stale-tab detektálás nem fut (csak idle-ben). A következő változtatás a régi If-Match-csel megy, és 409 → conflict, tehát adatvesztés nincs.

**Verzió:** `6.136.0` → `6.137.0` (minor; Robi: „mehet minor deploy”, 2026-11-25). `package.json` kézzel, `CHANGELOG.md` „Fixed” + „Changed”. A code review Robi szavára elmaradt („review skipp just commit”).

**Nyitott, nem ennek a feladatnak a része (kódolvasásból, nem ellenőrizve):**
- [ ] `TextFormattingRuleRow` (`MessageEditor.tsx`): hibás mentésnél nincs jelzés, a változás csendben elveszhet.
- [ ] `MediaEntityDialog` és `HeaderDetailDialog`: nincs mentés-sorosítás. Ha a felhasználó egy futó mentés közben gépel, a második PATCH ugyanazzal az If-Match-csel megy, és 409-et kaphat a saját mentésére.
- [ ] `handleWriteError`: egy elhagyott kártya késve érkező hibája (nem 409) „Save failed”-et mutat az éppen nyitott kártyán.

## 2026-11-25 — 6.137.0 deploy (6.135.2 + 6.136.0 + 6.137.0) (ÉLŐ mindkét tenanton; Robi: „mehet minor deploy”)

**Ami kimegy** (élő: `3480889` = 6.135.1 mindkét tenanton): a `e3e4585` (6.135.2, asset/creative/text-formatting/draft írók CAS), a `9b3524f` (6.136.0, Naming fül: a kiadott verzió a mentéssel megy) és ez az ág (6.137.0, autosave hiba után). Csak `src/`, tesztek, docs: nincs migráció, a lockfile, a `templates/`, a `next.config` és a `deploy/` változatlan a `3480889` óta.
**Touches:** a három fenti szakasz Touches-a és review-ja.
**Door:** kétirányú (`git revert`, push, deploy). Blast radius: mindkét tenant, minden mentés (szerver: CAS; kliens: MessageEditor).
**Planning review:** kihagyva, Robi szavára („review skipp just commit”, „mehet minor deploy”), mint a 6.135.1-nél.
**Jóslat:** a sikeres utak változatlanok; `npm ci` nem fut; maint ~1 s tenantonként; restart +1.

### Lépések
- [x] D1 pre-flight (csak olvasva, Box B): mindkét HEAD `3480889` (6.135.1), 0 tracked módosítás, `templates/` tiszta, nincs `.next-old`/`.next-build`; `mm6-deploy`/`mm6-maint` azonos a repóéval; / 61%, 2261 MB elérhető; pm2 restarts 3/3; error.log 6/9 sor; telekom `TEMPLATES_ROOT` megadva (a deploy nem érinti).
- [x] D2 helyben: `tsc` 0; lint 0 hiba / 145 warning; `npm test` 134 fájl / 1291 zöld.
- [x] D3 merge a main-be (`--no-ff`, `51b5bae`; a fa azonos a tesztelt `298f6fd`-vel), push `27a935d..51b5bae`. A fő checkout két untracked fájlja (más session munkája) érintetlen és nincs a pushban.
- [x] D4 `mm6-deploy telekom` (21:40–21:41 UTC): rc 0, `npm ci` nem futott, min. 840 MB elérhető, maint ~1 s. Kapu: HEAD `51b5bae`, 6.137.0, pm2 online, restarts 3→4, `/login` 200 (a publikus is), `/_next/image` 404, error.log 6 sor (változatlan), nincs `.next-old`/`.next-build`, 0 tracked módosítás, külső sablon-ujjlenyomat `74b3c043` (változatlan). Share oldalt nem kértem le (view countot írna).
- [x] D5 `mm6-deploy erste` (21:42–21:43 UTC; előtte `templates/` tiszta, 0 tracked módosítás): rc 0, `npm ci` nem futott, min. 993 MB elérhető, maint ~1 s. Kapu: HEAD `51b5bae`, 6.137.0, pm2 online, restarts 3→4, `/login` 200 (a publikus is), `/_next/image` 404, error.log 9 sor (változatlan), nincs maradék, `templates/` = `3480889`. A telekom `/login` utána is 200.

**Élő:** 6.137.0 (`51b5bae`) mindkét tenanton, 2026-11-25 21:41 UTC (telekom) / 21:43 UTC (erste). Deploy-logok: `/root/mm6-rollback/d1370-<tenant>-*.log` (+ `.mem`). Böngészős próba az élőn nem volt.

**Rollback:** elbukó build → semmi nem változott, a régi build szolgál ki (`git -C /var/www/mm6-<t> reset --hard 3480889`). Nem jön fel → maint marad, `.next-old` vissza, reset `3480889`, `pm2 restart`, `/login` 200, maint off. Siker után → `git revert -m 1` a három merge-re, push, deploy.

## 2026-11-26 — Autosave-szerkesztők: a három nyitott pont + a szövegformázó sor kurzorugrása (KÉSZ, 6.138.0, ÉLŐ mindkét tenanton 2026-11-26 óta, a 6.139.0-val; Robi: „Igen, mehet B”, „Yes, bump 6.138.0”)

Robi: „csináljuk meg a nyitott pontokat”, közben pedig: „a texformatting is elugrál nekem gépelés közben a sor végére”. Ág: `claude/autosave-editors` (a main `26456ee`-ről).

**A hibák (kódból követve, még nem reprodukálva; mindegyiket egy piros teszt dönti el):**
1. **`TextFormattingRuleRow`** (`MessageEditor.tsx:1668`), Robi tünete. A sor minden `rule.version` változáskor felülírja a helyi szövegét a szerverről (`useEffect([rule.id, rule.version])`), és a verziót a saját mentése is emeli. A lánc: PATCH → `invalidateQueries(["text-formatting"])` → refetch → a sor visszaírja azt a szöveget, ami a PATCH-ben ment ki. A mentés futása alatt gépelt karakterek eltűnnek, és mivel a mező értéke kívülről változik, a kurzor a sor végére ugrik. Ugyanitt két további hiba: nincs mentés-sorosítás (a második PATCH a régi verzióval megy, és 409-et kap a saját mentésére), és minden hiba (`!r.ok`) csendes.
2. **`MediaEntityDialog`** (asset és creative), három hiba:
   - Nincs mentés-sorosítás.
   - A 409 választ rossz kulcson olvassa: `current`/`row`-t keres, a szerver `currentRow`-t küld (`src/lib/optimistic.ts:22`). Ezért a konfliktus „error”-ként jelenik meg. Utána minden mentés megint 409-et kap, mert a snapshot nem lép előre, és csak a dialógus bezárása segít.
   - Ha a felhasználó a ‹ › léptetővel már másik elemre lépett, a később érkező válasz a régi elemet teszi vissza snapshotnak. A következő autosave az új elem mezőit a régi elem sorára írja. Ez látens adatrontás; a MessageEditor `openRowIdRef`-fel már kivédi.
3. **`HeaderDetailDialog`** (audience és topic): nincs mentés-sorosítás. 409-nél `setCommitted(current)` fut, erre az autosave effekt újra lefut, és a draftot az új verzióra küldi. Így a másik felhasználó mezőit csendben visszaírja: ez épp az a lost update, amit a spec §8.2 tilt.
4. **`MessageEditor.handleWriteError`**: egy elhagyott kártya késve érkező hibája (nem 409) a most nyitott kártyán mutat „Save failed”-et.

**A mechanizmus egy mondatban:** mind a négy szerkesztő kézzel írja a saját autosave-ciklusát (helyi buffer, snapshot, futó mentés, a válasz átvétele, 409, hiba), és mindegyikből más szabály hiányzik.

**Dokumentum és kód eltérései** (REBUILD_SPEC a Drive-on, 2026-11-25):
- A §8.2 és a §6.3 szerint a 409 terminális, csak Reload van, és a szerkesztő „must never auto-rebase-and-retry”. A §8.2 viszont ezt csak a Message Editorra mondja ki.
- A §6.3a (HeaderDetailDialog) és a §6.4 (MediaEntityDialog) ezt írja: „409 → setCommitted(currentRow) + Refreshed badge; user's draft fields are preserved”. Ez épp az a rebase, amit a §8.2 lost update-nek nevez, vagyis a spec ellentmond önmagának.
- A kódban a HeaderDetailDialog a §6.3a-t csinálja. A MediaEntityDialog egyiket sem: a rossz kulcs miatt error lesz belőle.
- A §6.3 (788. sor) „formatting rules popover”-t ír, a kódban soron belüli sorok vannak. A szövegformázó sor mentési szabályairól a spec nem ír.
- Szemantikai modell, ami ezt lefedné, nincs.

**Két út:**
- **A) Kis javítások komponensenként:** mindegyik komponens megkapja a hiányzó szabályt. Kisebb a diff, de a négy kézi ciklus marad, és a következő szerkesztő megint elfelejt egy szabályt.
- **B) A mechanizmus javítása (ajánlott):** egy közös hook, a `useVersionedAutosave` (`src/app/(app)/_components/`), ami egy helyen tartja a szabályokat:
  - egyszerre egy mentés fut;
  - választ csak a még nyitott sorra vesz át;
  - a 409 terminális, és csak Reload van;
  - hiba után csak változásra küld újra (`autosaveDue`, már tesztelt);
  - a buffert csak sorváltás tölti újra, a saját visszhangja nem.

  Erre áll át egyenként a `TextFormattingRuleRow`, a `HeaderDetailDialog` és a `MediaEntityDialog`. A MessageEditor a saját ciklusán marad (kétlépéses mentés, Global, released version), és csak a 4. pont javítását kapja; az átállítása későbbi szelet lehet. Testvérhibák, amiket bezár: a fenti 1–3. mind, és mindegyikre a régi viselkedéssel pirosra menő teszt jön.

**Touches:**
- A fenti három komponens és a `MessageEditor.handleWriteError`.
- Szomszédok: a `/api/text-formatting/[id]`, `/api/assets/[id]`, `/api/creatives/[id]`, `/api/audiences/[id]` és `/api/topics/[id]` útvonal. Mind `makeItemRoute`, a 409 `{currentRow}`-t ad, és ez nem változik.
- Az `autosaveDue` (`src/lib/version-apply.ts`).
- Szerződés: REBUILD_SPEC §6.3, §6.3a, §6.4 és §8.2.

**Door:** kétirányú (`git revert`). Csak a klienst érinti, nincs séma- vagy szerverváltozás. Blast radius: napi használatú szerkesztők mindkét tenanton (asset/creative dialógus, audience/topic fejléc-dialógus, szövegformázó sorok). Deploy csak Robi szavára.

**Jóslat:**
- Ami változik: a mentés futása alatt gépelt szöveg megmarad, és a kurzor nem ugrik. A saját mentésre nem jön 409. Egy valódi ütközés mindhárom helyen conflict + Reload lesz, és nem ír vissza semmit. A szövegformázó soron is látszik a hiba.
- Ami nem változik: a szerver, a 400 ms-os debounce, a mentett mezők és a MessageEditor mentési útja.
- Ismeretlen: jsdom-os komponens-teszt még nincs a repóban. A `components` vitest projekt be van állítva, de nincs benne fájl, ezért az S1 a teszt-keretet is megadja.

**Seam:** B-nél a hook nyilvános felülete, a `components` vitest projektben (jsdom), `react-dom/client` + `act` és hamis `fetch` mellett, új függőség nélkül. A-nál ugyanez a teszt-mód, csak a komponenseken.

**Szeletek (B):**
- [x] S1 Piros tesztek a hookra (az öt szabály, köztük a saját visszhang esete), aztán maga a hook.
- [x] S2 A `TextFormattingRuleRow` átáll a hookra, és a soron megjelenik a hiba- és conflict-jelzés. Előbb piros teszt a soron: a futó mentés alatt gépelt szöveg megmarad.
  - Kész 2026-11-26: `src/lib/autosave.ts` (tiszta reducer, 28 teszt), `_components/useVersionedAutosave.ts`, `_components/SaveStatus.tsx` (közös `SaveIndicator` + `ConflictBar`; a MessageEditor is erre állt át). A 11 komponens-teszt a régi kódon mind piros volt, most zöld.
  - Két új testvér, mindkettő piros volt a régi kódon: (a) egy másik MC lokális szabályát a sor megnyitása 400 ms után csendben erre az MC-re írta át (`formattingMcScope`); (b) a szóközzel tárolt méretlista („300x250, 728x90”) megnyitáskor magától PATCH-et küldött. Most a diff a tárolt sor saját draftjához mér.
- [x] S3 A `HeaderDetailDialog` átáll a hookra; 409 → conflict-sáv Reloaddal (K2).
  - Kész 2026-11-26: `tests/components/header-detail-dialog.test.tsx`, 4 teszt, a régi kódon mind piros volt. A 409 után nem megy ki semmi a peer verzióján, és a Reload a tárolt sort veszi át. Egyszerre egy mentés fut, a közben gépelt szöveg a visszakapott verzión (If-Match 2) megy ki. Tiszta formon a peer újabb sorát PATCH nélkül átveszi. Az 1. sor késő válasza nem kerül a 2. sorra. A rekey a hook `adopt`-jával lép tovább.
- [x] S4 A `MediaEntityDialog` átáll a hookra; 409 → conflict + Reload; a léptetés közben érkező válasz nem írja át az új elemet.
  - Kész 2026-11-26: `tests/components/media-entity-dialog.test.tsx`, 3 teszt az `AssetDetailDialog`-on át, a régi kódon mind piros volt. A 200-as választ most a `queryKey` egyes számú kulcsán olvassa (`asset`/`creative`), ahogy a `makeItemRoute` küldi. Az archive/restore a hook tárolt sorának verzióját küldi.
- [x] S5 `MessageEditor.handleWriteError`: az elhagyott kártya hibája nem jelenik meg (a `SaveChange` viszi a sor id-ját).
  - Kész 2026-11-26: `tests/components/message-editor-left-card.test.tsx`, 2 teszt, a régi kódon mind piros volt. Egy új testvért is bezár: az elhagyott kártya késő sikeres mentése „Saved”-et villantott az új kártyán (`onSuccess` → `markSaved`).
- [x] S6 tsc, lint, `npm test` (az integrációs csomaggal együtt), a spec §6.3a, §6.4 és §8.2 frissítése a K2 szerint, bump-javaslat.
  - 2026-11-26: tsc tiszta. `npm test`: 139 fájl, 1339 teszt zöld (az integrációs csomaggal, `mm6-test-pg`). `npm run lint`: 0 hiba, 136 figyelmeztetés; az érintett fájlokban kevesebb, mint előtte (MessageEditor 20 → 18, MediaEntityDialog 4 → 0, az új fájlok tiszták).
  - A spec (Drive, `mm6-docs/REBUILD_SPEC.md`, a 2026-11-25-i fájl) öt helyen javult, mindegyik „(Robi, 2026-11-26; branch `claude/autosave-editors`, not deployed yet)” jelöléssel: §6.3a mentési szabály és reseed rule, §6.4 autosave, §6.3 Content sor (a szövegformázó sor mentése), §8.2 layer 2 (mind a négy szerkesztőre, a hookkal és a reducerrel). A Drive-másolat bájtra azonos a szerkesztettel (`cmp`).

Az S2–S4 egymástól független, de mindegyik az S1-re épül. B-nél a terv kódolás előtt Codex + Chief Architect review-t kap, mert új közös réteg, hacsak Robi nem mondja, hogy hagyjuk ki.

**Nem része, csak feljegyezve (kódból, nem ellenőrizve):** ha a MessageEditorban vagy a MediaEntityDialogban az utolsó gépelés után 400 ms-on belül lépsz másik elemre (vagy zárod be), az a változás nem megy ki, mert az időzítőt a sorváltás törli.

**Robi döntései (2026-11-26, „Igen, mehet B”):** K1 = B; K2 igen (a 409 a dialógusokban is terminális, csak Reload, és a spec §6.3a/§6.4 erre javul); K3 igen; K4 igen.

**Chief Architect (`~/agent-bus/answers/20261126-0945-mm6-versioned-autosave-hook.md`): OK with changes.** Beépítve:
- Az R1–R5 tiszta reducerbe kerül a `src/lib/autosave.ts`-be (az `autosaveDue` mellé), node-tesztekkel; a hook csak az időzítőt, a fetch-et és a state-et köti rá.
- R5: amíg mentés fut, vagy az állapot nem idle, a sor-propot figyelmen kívül hagyja (a saját mentés SSE-visszhangja megelőzheti a PATCH válaszát). „Tiszta” = a diff üres ÉS az állapot nem saving/error. Teszt: tiszta állapotban érkező peer-sor átvétel, PATCH nélkül.
- R2: elhagyott sor válaszánál az állapothoz nem nyúl, de az `onSaved` (invalidálás) lefut.
- R3: conflictban a draft látható marad; a Reload semmit nem küld. Teszt: Reload után nincs PATCH a következő szerkesztésig.
- Közös `ConflictBar` (csak props), és a MessageEditor is erre áll át ugyanabban a szeletben. Ugyanezért a három, betűre azonos `SaveIndicator` is egy közös komponens lesz; K2 után a dialógusok conflict-szövege úgyis a MessageEditoré lesz („Conflict — reload needed”).
- A hook legfeljebb 9 bemenetet kap; az `autosaveDue` `versionNo: null`-t kap.
- Sorrend: az S5 független és kicsi, mehet előre. A jsdom már devDependency (`^25.0.1`), új függőség nem kell.
- A <400 ms-os elvesztett szerkesztés lépéskor/bezáráskor ismert adatvesztési szél; Robi dönt (flush sorváltáskor/unmountkor), nem része ennek.

**Codex (`~/agent-bus/answers/20261126-0945-mm6-versioned-autosave-hook.codex.md`): OK with changes.** Beépítve:
- R2: a válaszhoz a sor kulcsa mellett egy szerkesztési generáció (`session`) is kell. Minden újratöltés (sorváltás) növeli, és csak az azonos generációjú válasz számít. Különben A → B → A után A régi válasza a régi listából újratöltött draft alá kerülne, és a következő autosave visszaírná a saját mentést. A fejléc-dialógus kulcsa `kind:id`. Elhagyott sor sikeres mentésénél az `onSaved` (invalidálás) fut.
- Minden átmenet specifikálva: a Save, a Cancel és az `adopt` sem lép ki a conflictból. Az időzítő a küldés pillanatában a reducerben újraellenőriz: conflict, sorváltás és kikapcsolt Autosave után sem küld. Az Autosave ezért a reducer állapotában van.
- Érték szerinti egyezés: a szövegformázó sor draftja a tárolt alakot tartja (`formattingScope` csv-szövegként, nem tömbként), így egy azonos értékű, újraépített draft nem számít változásnak. Erre regressziós teszt kerül.
- A reprodukció a hook előtt jön: a szövegformázó soron megvan (5 piros). A dialógusoknál is a mostani kódon kell pirosnak lennie, mielőtt átállnak. A kurzorugrást `selectionStart`-tal is ellenőrizni kell, nem csak az értékkel.
- A végén friss kontextusú diff/security review jön (a loop 6. lépése, nagy blast radius). A spec §6.3a „Reseed rule” bekezdése is frissül, nem csak a 409-es.
- K4 (Robi: igen): új szabálynál a létrehozás POST, amit a PATCH-hook magától nem fed le. A hook ezért kap egy `create` ágat: amíg nincs sor, a mentés POST, és ugyanaz a komponens marad mountolva, így a fókusz és a közben gépelt szöveg megmarad. Előbb piros teszt a mostani kódon.

**Piros előbb (S2 reprodukció, a mostani kódon):** `tests/components/text-formatting-rule-row.test.tsx`, 5/5 a jósolt tünettel bukik. A mentés alatt gépelt „c” eltűnik (`expected 'ab' to be 'abc'`, ez a kurzorugrás), soha nem megy ki, egy második PATCH is elindul a futó mentés mellett, és sem `save-indicator--error`, sem `--conflict` nincs. Ehhez a `TextFormattingRuleRow` és a `FormattingRule` exportot kapott.

**Kérdések Robinak:**
- K1: A vagy B? Ajánlom: B.
- K2: A két dialógusban is terminális legyen a 409, csak Reloaddal (mint a §8.2-ben és a MessageEditorban), és a spec §6.3a/§6.4 „Refreshed” sorát erre javítsam? Ajánlom: igen, mert a mostani „Refreshed” viselkedés csendben visszaírja a másik felhasználó mezőit.
- K3: A szövegformázó soron hibánál és conflictnál egy kis jelzés kerüljön a sor mellé a meglévő `save-indicator` osztállyal, conflictnál „Reload” linkkel? Ajánlom: igen.
- K4: Új szabály-sor mentésekor a draft sor kicserélődik a tárolt szabályra. Ilyenkor elveszik a fókusz és a közben gépelt karakter (kódból, nem ellenőrizve). Ez is kerüljön bele az S2-be? Ajánlom: igen, ha gépelés közben ezt is látod.

**Review (2026-11-26)**

*Jóslat és eredmény:*
- Bejött: a mentés futása alatt gépelt szöveg megmarad, és a kurzor nem ugrik (`selectionStart`-tal is tesztelve). A saját mentésre nem jön 409, a valódi ütközés mindhárom helyen conflict + Reload, és nem ír vissza semmit. A szövegformázó soron látszik a hiba és a conflict.
- Nem változott: a szerver, a 400 ms-os debounce és a mentett mezők. A MessageEditor saját mentési útja is maradt; ott csak az S5-ös őr került be, plusz a közös `ConflictBar` és `SaveIndicator`.
- Az ismeretlen: a jsdom-os keret (`tests/components/dom.ts`) új függőség nélkül megvan; csak egy `ResizeObserver`-csonk kellett hozzá.
- Amit a terv nem látott előre, négy testvér, mind piros volt a régi kódon:
  - egy másik MC lokális szabályát a megnyitás csendben átírta;
  - a szóközös méretlista magától PATCH-et küldött;
  - a MediaEntityDialog a 200-as választ is rossz kulcson olvasta volna;
  - az elhagyott kártya késő „Saved”-je az új kártyán villant.

*Friss kontextusú diff/security review: „OK with changes”.* Négy pontot javítottam, mindegyikre előbb piros teszt jött (egy reducer-teszt és négy komponens-teszt):
1. **(közepes)** Ha a hook egy 200-as választ nem tud elolvasni (nem JSON a törzs, vagy hiányzik a mentett sor), a mentés örökre „Saving…” maradt, és utána semmilyen mentés nem indult, a kézi Save sem. Ennek az oka: a `.then(ok, err)` nem kapja el az `ok`-ban dobott hibát. Most a kérés minden kimenete egyetlen eseményként jön vissza, az olvashatatlan válasz is „Save failed”, és a következő változás újra küld.
2. Conflictban a két dialógus Save és Cancel gombja tiltott (Autosave kikapcsolva). Eddig nem csináltak semmit, mert a conflictból csak a Reload vezet ki; a MessageEditor Save gombja már eddig is így viselkedett.
3. A szövegformázó sor Reloadja frissíti a `["text-formatting"]` listát, mint a dialógusok, így az előnézet a tárolt szabállyal formáz.
4. A reducer `adopt` ága is lefuttatja az `undue`-t: ha az átvett sor már a draftot tartja, az állapot nem marad „saving”. Ma nem elérhető, de a reducer így minden eseményre helyes.

Security: nincs új végpont (a `POST /api/text-formatting` megvolt). Az If-Match a szerver verziószáma, a hibaszöveg React `title`-ként jelenik meg.

*Ellenőrzés a javítások után:* tsc tiszta. Unit + components: 55 fájl, 563 teszt zöld. A módosított fájlok lintje: 0 hiba, 24 figyelmeztetés, mind változatlan sorokon. A teljes `npm test` az integrációs csomaggal a javítások után: 139 fájl, 1344 teszt zöld (előtte 1339, plusz az 5 új).

*A spec:* REBUILD_SPEC (Drive, a 2026-11-25-i fájl) §6.3, §6.3a, §6.4 és §8.2 frissítve, „not deployed yet” jelöléssel. Deploy után ezt a jelölést le kell venni.

*Nyitott, nem része ennek (Robi dönt; kódból követve, nem futtatva, ha nincs másképp írva):*
- **Régi, talán komoly:** a csatornából képzett audience-sorok (`channelToAudience`, beégetett `version: 1`) a `HeaderDetailDialog`-ban nyílnak meg, és a `/api/audiences/<csatorna-id>`-ra autosave-elnek. A csatorna- és az audience-id ütközhet (`MatrixGrid.tsx:208-211`). Ha az azonos id-jú audience 1-es verzión van, a mezőit felülírja. Ha nem, conflict jön, és a Reload egy idegen audience-t tölt be. Az `isChannelRow` csak a Delete gombot rejti el. A régi kód rosszabb volt (rebase, majd újraküldés). Saját szeletet érdemel. → Terv és piros tesztek: lent, „Fejléc-dialógus: a csatorna-sor egy idegen audience-re ír”.
- A → B → A egy mentés ideje alatt: visszatérve a draft a lista régi A-sorából töltődik újra. Ha azonnal gépelsz, a mentés a régi verzión megy ki, és a saját mentésre jön egy „Someone else saved…” conflict. Nem ír felül semmit, de félrevezető. A reviewer saját teszttel futtatta.
- Új szabály törlése, amíg a létrehozó POST fut: a sor később visszajön (a régi kód is így viselkedett). A szövegformázó DELETE 409-e néma (régi).
- Autosave kikapcsolva: amíg az elhagyott elem mentése fut, a Save némán nem csinál semmit (R1), és az állapot idle-t mutat.
- A dialógusokban Autosave ON mellett hibánál nincs Save gomb (a MessageEditorban van).
- A 400 ms-on belüli utolsó szerkesztés léptetéskor vagy bezáráskor elveszik (lásd fent; flush sorváltáskor/unmountkor).
- A `DimensionGrid/useRowAutosave.ts` külön cellamentés, nem állt át.
- Ha egy létrehozott slot szabályát máshol archiválják, újramountoláskor create módba eshet vissza (szélső eset).
- Nincs teszt a rekey `adopt`-ra és az archive/restore verziójára.

*Bump:* `6.137.0` → `6.138.0` (minor), Robi: „Yes, bump 6.138.0”. A `package.json` kézzel van átírva, a lockfile érintetlen, és van CHANGELOG-sor. Ok: látható viselkedésváltozás. A 409 a dialógusokban terminális, conflict-sávval, a szövegformázó soron hiba- és conflict-jelzés van.

*Lecke, javaslat (Robi dönt):* minden új autosave-es szerkesztő egy verziózott sorra a `useVersionedAutosave`-et használja, ne saját ciklust. A szabályokat a `tests/unit/autosave.test.ts` önmagában is ellenőrzi. Egy sor a `ui.md`-be vagy az AGENTS.md „Workflow notes” részébe arról, hogy új szerkesztő ezt használja.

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

## 2026-11-26 — 6.139.0 deploy (6.138.0 + 6.139.0) (ÉLŐ mindkét tenanton; Robi: „merge-öld a main-be és mehet a deploy”, „Mehet az erste”)

**Ami kimegy** (élő: `51b5bae` = 6.137.0 mindkét tenanton): a `claude/header-dialog-channel-row` ág, rajta a 6.138.0 (`dbdd4c1` + `59441fd`: a HeaderDetailDialog, a MediaEntityDialog és a szövegformázó sor egy közös hookon, `useVersionedAutosave`; a MessageEditor saját mentési útja marad, ott csak az S5-ös őr, a közös `ConflictBar` és `SaveIndicator` került be) és a 6.139.0 (`b0a0dba` + `c803410` + `e86ba2f`: a csatorna-sor fejléc-dialógusa csak olvasható). Csak `src/` (kliens), tesztek, docs: nincs migráció; a lockfile, a `templates/`, a `next.config.ts` és a `deploy/` változatlan a `51b5bae` óta.
**Touches:** a két fenti szakasz Touches-a és review-ja (Autosave-szerkesztők, 2026-11-26; Fejléc-dialógus csatorna-sor, 2026-11-26); a spec §6.3 / §6.3a / §8.2 (Drive, `REBUILD_SPEC.md`, 2026-11-26).
**Door:** kétirányú (`git revert -m 1`, push, deploy). Blast radius: mindkét tenant, a UI minden autosave-szerkesztője.
**Planning review:** `~/agent-bus/requests/20261126-1209-mm6-6.139.0-deploy.md`. CA: OK with changes (együtt menjen ki; telekom kanári; D4 és D5 között Robi 2 perces kézi próbája a telekomon; merge `git add` nélkül, a merge fája = az ág fája; `node -v`). Codex: OK with changes (a `.mm6-lock-sha` bélyeg a D1-ben; memória-mintavétel, 120 MB alatt `next build` kilövése; `/_next/image` 404; a share-oldal kimarad, dokumentálva; a lépések itt, checkboxként; a spec „not deployed yet” jelölőinek levétele siker után). Eltérés: a CA a kézi próbát kéri, a Codex elfogadja a hiányát maradék kockázatként: Robi dönt a D4 után.
**Jóslat:** a sikeres mentési utak változatlanok, a szerver érintetlen; `npm ci` nem fut (a bélyeg = a lockfile hash-e mindkét tenanton); maint ~1 s tenantonként; restart +1.

### Lépések
- [x] D1 pre-flight (csak olvasva, Box B, 11:1x UTC): mindkét HEAD `51b5bae` (6.137.0), 0 tracked módosítás, `templates/` tiszta, nincs `.next-old`/`.next-build`; `mm6-deploy`/`mm6-maint` azonos a repóéval; `.mm6-lock-sha` = a lockfile hash-e (`7138f573…`) mindkét tenanton, és = a helyi lockfile-é; / 61%, 2298 MB elérhető; pm2 restarts 4/4; Node v24.22.3, Next 16.4.5 (a floor-on); külső sablon-ujjlenyomat `74b3c043`. error.log: telekom 0 sor, erste 18 sor (napi rotálás 00:00-kor; a mai sorok `Server Reference ID … Received "x"` szkenner-próbák, nem a kódunk).
- [x] D2 helyben (`e86ba2f`): `tsc` 0; lint 0 hiba, a warningok azonosak a bázissal; `npm test` 139 fájl / 1348 zöld (integrációval).
- [x] D3 merge a main-be (`--no-ff`, `git add` nélkül, `8f1bd85`; a merge fája azonos az ág csúcsáéval, `a8b8b04`), push `26456ee..8f1bd85`. A fő checkout két untracked fájlja (más session munkája) érintetlen és nincs a pushban.
- [x] D4 `mm6-deploy telekom` (11:14–11:15 UTC): rc 0, `npm ci` nem futott, min. 753 MB elérhető (a 120 MB-os őr nem lőtt), maint ~1 s. Kapu: HEAD `8f1bd85`, 6.139.0, pm2 online, restarts 4→5, `/login` 200 (a publikus is), `/_next/image` 404, error.log 0 sor (változatlan), nincs `.next-old`/`.next-build`, 0 tracked módosítás, külső sablon-ujjlenyomat `74b3c043` (változatlan). Share oldalt nem kértem le (view countot írna).
- [x] Robi döntése a D4 után: „Mehet az erste”, kézi próba nélkül. A CA kérte a próbát, a Codex maradék kockázatként elfogadta a hiányát; a kézi próba nem volt meg, a mentési szabályokat csak a jsdom-tesztek fedik.
- [x] D5 `mm6-deploy erste` (11:31–11:32 UTC; előtte `templates/` tiszta, 0 tracked módosítás): rc 0, `npm ci` nem futott, min. 701 MB elérhető, maint ~1 s. Kapu: HEAD `8f1bd85`, 6.139.0, pm2 online, restarts 4→5, `/login` 200 (a publikus is), `/_next/image` 404, error.log 18 sor (változatlan; a mai sorok szkenner-próbák), nincs maradék, `templates/` = `51b5bae`. A telekom `/login` utána is 200 (helyi + publikus).
- [x] Rögzítés: ez a szakasz, az infra-map Box B sora, a spec (Drive, `REBUILD_SPEC.md`) hat „not deployed yet” jelölője → „6.138.0 / 6.139.0, live on both tenants since 2026-11-26” (a Drive-másolat `cmp`-vel azonos).

**Élő:** 6.139.0 (`8f1bd85`) mindkét tenanton, 2026-11-26 11:15 UTC (telekom) / 11:32 UTC (erste). Deploy-logok: `/root/mm6-rollback/d1390-<tenant>-*.log` (+ `.mem`). Böngészős próba az élőn nem volt (Robi döntése).

**Rollback:** elbukó build → semmi nem változott, a régi build szolgál ki (`git -C /var/www/mm6-<t> reset --hard 51b5bae`). Nem jön fel → maint marad, `.next-old` vissza, reset `51b5bae`, `pm2 restart`, `/login` 200, maint off. Siker után → `git revert -m 1 <merge>`, push, deploy.

## 2026-11-27 — Creative Library dialógus fejléce a draft-szerkesztő mintájára (KÉSZ, 6.140.0, ÉLŐ mindkét tenanton 2026-11-27 óta; Robi: „6.140.0 (minor)”; ág `claude/creative-dialog-header-c42da3`, a main `b255edd`-ből)

Robi kérése (2026-11-27, két képernyőképpel, a megosztott jegyzetmappában): „itt az status jelző pötty kéne legyen mint a editorban, elég fentre csak az MC szám és variant, és version _n léptetőt pedig tegyük léptető helyet n5 n6 labelekkét mint a darft variánsok kontrolja, a Banner version label csak Version legyen mert ez is pl nem banner hanem video”.

**Megfigyelve a kódban (2026-11-27):**
- A dialógus a közös `MediaEntityDialog` (`src/app/(app)/_components/MediaEntityDialog.tsx`), ezt használja a `CreativeDetailDialog` (Creative Library + dashboard `CreativeStrip`) és az `AssetDetailDialog` is. A fejléc ma: `‹ fájlnév MC130a › 2/2`, zöld `status-badge` („Active”/„Archived”, az `archivedAt`-ból), `nav-stepper` `‹ 6 · 2/2 ›`, `SaveIndicator`.
- **A két léptető nem ugyanaz.** A `‹ › 2/2` a Library szűrt listájának kreatívjai között lép (`entities` = `filtered`, mint a draftban a `‹ MC408c › 4/6`). A `‹ 6 · 2/2 ›` (`versionNav`) ugyanannak a kreatívnak a verziócsaládján belül lép: a `groupCreativeVersions` a fájlnév `_nN` tokenje szerint csoportosít és rendez (`src/lib/group-creative-versions.ts`), a címke viszont a `bannerVersion` mező („6”), ha ki van töltve, és csak üres mezőnél `n{N}` a fájlnévből (`versionLabel`, `CreativeDetailDialog.tsx:103`).
- A draft-szerkesztő pöttye: `message-editor__status-dot size-2.5 rounded-full` + `STATUS_COLOR[status]` (`status-dot--{draft,…,dead}`, a Design fül színei), az MC **státuszát** mutatja. A variánsvezérlő: `draft-variants__list tab-bar tab-bar--segmented` + `tab-bar__tab` / `--active` (`DraftVariantSwitcher.tsx`).
- „Banner version” csak a `CreativeDetailDialog.tsx:192`-ben van; az oszlop `creatives.banner_version` (szabad szöveg; az XLSX-import a „Version” oszlopból tölti, az MCP `banner_version`-ként írja).

**Touches:** `MediaEntityDialog` fejléce (pötty, cím, verzióvezérlő), `CreativeDetailDialog` (cím, címkék, mezőfelirat). Szomszédok: `CreativeLibrary.tsx` (a `versions` családot adja, nem változik), `CreativeStrip.tsx` (verziók nélkül hívja, nem változik), `AssetDetailDialog` (ugyanaz a fejléc: K3), `useVersionedAutosave` (nem változik). Dokumentum: REBUILD_SPEC §6.4 „Detail dialog” (Header: „file name title + subtitle …, Active/Archived status badge”) és §21 (Version vs variant), a Drive-fájl 2026-11-26-i; a `MediaEntityDialog` utolsó commitja 2026-11-26 10:31, a spec frissebb vagy egyidős. A §6.4 Header-mondata a változás után elavul: a végén frissítem. Szemantikai modell, ami lefedné, nincs.

**§21 és a „Version” felirat:** a kreatív `_nN`-je a §21 szerint a **released version** (ugyanaz, mint a `version_no` / `-n_`), és a §21 szerint a UI-szöveg a „released version” és „saved version” nevet használja. A dialógusban saved version nem látszik, így a puszta „Version” itt nem téveszthető össze vele, de a Naming fül ugyanezt az értéket „Released version”-nek hívja (K4).

**Door:** kétirányú (`git revert`), csak kliens: nincs séma, route, MCP vagy szerver-változás. Blast radius: a Creative Library és a dashboard kreatívdialógusa, K3-tól függően az Assets dialógus is, mindkét tenanton. Planning review nem kell (nincs új réteg, séma, auth, deploy).

**Jóslat:**
- Változik: a fejlécben `‹ ● MC130a › 2/2 [n5 n6]`; a pötty title/aria-labelje mondja az állapotot; a fájlnév csak a File sorban; a mezőfelirat „Version” (vagy K4 szerint); egy `n5`-re kattintás a régi fájlt nyitja (File sor, előnézet), ahogy ma a léptető.
- Nem változik: a lista-léptető és a ←/→ billentyűk, az Archive/Restore, az Autosave és a mentés, a verziócsalád összeállítása és sorrendje, a `bannerVersion` adat.
- Ismeretlen: hány családban van két fájl ugyanazzal az `_nN`-nel (pl. jpg és png, mindkettő n2): ott két egyforma címke állna; a gombok `title`-je a fájlnevet mondja.

**Seam:** a `CreativeDetailDialog` komponens, ahogy a `CreativeLibrary` hívja; `tests/components/creative-detail-dialog.test.tsx` a meglévő `tests/components/dom.ts` keretével (jsdom, új függőség nélkül). Piros előbb: a cím `MC130a` és nem a fájlnév; van `status-dot`, nincs „Active” badge; a verziók `n5` `n6` gombok, az aktív `tab-bar__tab--active`; `n5`-re kattintva a File sor az n5 fájlé; a felirat „Version”, nincs „Banner version”.

**Szeletek:**
- [x] S0 Piros komponens-tesztek (fent).
- [x] S1 Fejléc: pötty (a meglévő `status-dot` + méret a draft-szerkesztőé), cím = MC-szám + variáns (font-mono, mint a `message-editor__mc-label`; MC nélküli kreatívnál marad a fájlnév), a `nav-stepper` helyén `tab-bar tab-bar--segmented` verziógombok `n{N}` címkével a fájlnév `_nN`-jéből (ugyanaz a token, ami szerint a család rendez). Mezőfelirat K4 szerint. `component-inventory.md` frissítése.
- [x] S2 tsc, lint, `npm test`; ~~böngésző a lokális dev szerveren, csak nézve (a dev az élő DB-t látja: mezőt nem szerkesztek, Archive-ot nem nyomok); képernyőkép az új fejlécről~~ (Robi: „Hagyd ki”); a spec §6.4 Header-mondata; review-szakasz; bump-javaslat.

**Kérdések Robinak (ajánlással):**
- K1: A cím melletti `‹ › 2/2` a lista kreatívjai között lép, a `‹ 6 · 2/2 ›` a fájlverziók között. Csak az utóbbit cserélem `n5 n6` gombsorra, a lista-léptető marad (mint a draftban). Ajánlom: így. A gombsor egyetlen verziónál is látszik (`n1`), mert a fájlnév kikerül a címből, és a verzió csak így marad a fejlécben.
- K2: Mit mutasson a pötty? Ajánlom: a kreatív saját állapotát (élő = `status-dot--active` zöld, archivált = `status-dot--inactive` szürke), ezt váltja az Archive/Restore. A másik út az összekötött MC130a státusza, mint a draftban; ehhez külön lekérés kell, és egy MC-nek több audience-példánya lehet eltérő státusszal.
- K3: Az Assets dialógus ugyanezt a fejlécet használja. Ajánlom: ott is pötty legyen a badge helyett (egy közös fejléc). A másik út: csak a kreatívoknál (egy új prop).
- K4: A mezőfelirat „Version” (ahogy kérted) vagy „Released version” (a §21 és a Naming fül szava ugyanerre az értékre)? Ajánlom: „Released version”, hogy egy jelentésnek egy neve legyen.

**Robi döntései (2026-11-27):**
- K1: az ajánlás szerint (a lista-léptető marad; `n5 n6` gombsor a verzióléptető helyén, egyetlen verziónál is).
- K2: „nem az active badge helyén hanem az MC szám előtt mint az editorban, és igen állapotát status dot active zöld archivált szürke”. A pötty a cím előtt áll, a nyilak között (mint a `message-editor__status-dot`); a badge megszűnik.
- K3: az ajánlás szerint (az Assets dialógusban is pötty, a fájlnév előtt).
- K4: „Released version”.

**Review (2026-11-27)**

*Ami elkészült* (`claude/creative-dialog-header-c42da3`):
- `MediaEntityDialog` fejléce: `media-entity-dialog__status-dot` a cím előtt (globális `status-dot`, `size-2.5`; élő `status-dot--active`, archivált `status-dot--inactive`, a szöveg a `title`/`aria-label`-ben); a régi `status-badge` kiment. Ez az Assets dialógusra is vonatkozik (K3). Új prop: `titleIsMcLabel` (`media-entity-dialog__title--mc`, font-mono text-base). A `nav-stepper` verzióléptető helyén `media-entity-dialog__versions` (`tab-bar tab-bar--segmented`, `tab-bar__tab` / `--active`); a gomb `title`-je a fájlnév.
- `CreativeDetailDialog`: cím = `MC{szám}{variáns}`, MC nélkül a fájlnév; a verziócímke `n{N}` a fájlnév `_nN`-jéből, nem a `bannerVersion`-ből; a gombsor egy verziónál is látszik; a mezőfelirat „Released version”.
- `component-inventory.md`: a három új név, a `nav-stepper` sora frissítve. Spec: REBUILD_SPEC §6.4 „Header” a Drive-on (2026-11-27, „not deployed yet” jelöléssel; `cmp`-pel ellenőrizve).

*Piros előbb:* `tests/components/media-entity-dialog-header.test.tsx`, 8 tesztből 7 piros a régi kódon (a cím a fájlnév volt; nincs pötty; van `nav-stepper`; egy verziónál nincs gomb; „Banner version”; az asset-fejlécen nincs pötty). Őrző, elsőre zöld: MC nélküli kreatívnál a cím a fájlnév.

*Ellenőrzés:* `npx tsc --noEmit` 0 hiba. `npm run lint` 0 hiba, 136 warning; az érintett fájlokban egy, a régi `CreativeDetailDialog.tsx:131` (`set-state-in-effect`, nem változott). `npm test` (az integrációs csomaggal, `mm6-test-pg`): 140 fájl, 1356 teszt zöld (a 6.139.0-n 139 / 1348; +1 fájl, +8 teszt).
*Böngészős próba: nem volt.* A lokális dev szerver (6011) a loginra dobott, és Robi a „Hagyd ki”-t választotta; a fejlécet csak a jsdom-tesztek látták, képernyőkép nincs. A méretet és az igazítást (pötty, mono cím, gombsor) senki nem nézte meg.

*Jóslat és eredmény:* a megjósolt változások teszttel igazolva (cím, pötty, gombsor, kattintásra a régi fájl, felirat). Ami nem változik: a lista-léptető, az Autosave, az Archive (a régi `media-entity-dialog.test.tsx` zöld). A két egyforma `_nN`-ű fájl esete nincs megnézve az adatban.

*Önellenőrzés a terv ellen* (kétirányú ajtó, kis blast radius): a diff a K1–K4 döntéseket valósítja meg, két komponensfájl, egy tesztfájl, inventory, todo. Nem kért dolog nincs benne.

*Dokumentum és kód, nyitva (Robi dönt):* a `creatives.banner_version` szabad szöveg és a fájlnév `_nN`-je két forrás ugyanarra a released versionre; eltérhetnek, és mostantól a fejléc a fájlnévét mutatja, a mező a kézzel írtat.

*Bump:* `6.139.0` → `6.140.0` (minor: látható UI-változás a kreatív- és asset-dialógus fejlécében), Robi: „6.140.0 (minor)”. A `package.json` kézzel átírva, a lockfile érintetlen; CHANGELOG-sor kész.

*Nyitott:* merge a main-be, push és deploy csak Robi szavára.

## 2026-11-27 — 6.140.0 deploy (Creative Library dialógus fejléce) (ÉLŐ mindkét tenanton; Robi: „merge main-be és deploy mindkét tenantra”)

**Ami kimegy** (élő: `8f1bd85` = 6.139.0 mindkét tenanton): a `claude/creative-dialog-header-c42da3` ág, rajta `b2b5462` (a kreatív- és asset-dialógus fejléce: státuszpötty, MC-címke mint cím, `n5 n6` verziógombok, „Released version”) és `8839df1` (6.140.0, CHANGELOG). Csak `src/` (kliens), teszt, docs: nincs migráció; a lockfile (`7138f573…`), a `templates/`, a `deploy/`, a `next.config.ts`, a `db/` és a `src/app/api/` változatlan a `8f1bd85` óta.
**Touches:** a fenti szakasz Touches-a és review-ja (Creative Library dialógus fejléce, 2026-11-27); a spec §6.4 „Header” és §21 (Drive, `REBUILD_SPEC.md`, 2026-11-27; a §6.4 ma reggeli frissítése óta a kód nem változott). Szemantikai modell, ami lefedné, nincs.
**Door:** kétirányú (`git revert -m 1`, push, deploy). Blast radius: mindkét tenant, a kreatív-dialógus (Creative Library, dashboard CreativeStrip) és az asset-dialógus fejléce.
**Planning review:** `~/agent-bus/requests/20261127-1235-mm6-6.140.0-deploy.md`.
- CA: **OK**. Kézi próba a D4 és D5 között nem kell; opcionálisan a D5 után Robi megnyit egy többverziós és egy MC nélküli kreatívot, ez nem kapu. A `banner_version` / `_nN` kettősség nem blokkol, nyitva marad Robinak. Az `_nN` nélküli fájl „n1” gombot kap, ami nincs a fájlnévben: elfogadható, és a „shows the single version too” teszt lefedi. Takarítás-ellenőrzés tenantonként. A Drive-spec szerkesztését a riportban említeni kell. A CA 11-23-i jelzése szerint a box Node v20-on van. Ez elavult: a D1 ma v24.22.3-at mért.
- Codex: **OK with changes**. (1) A lépések itt, checkboxként, mindkét verdikttel. A tervező commit miatt a merge-fa = az ág új csúcsáé. (2) Az `mm6-deploy` az `origin`-ról húz: mindkét tenant előtt `git ls-remote origin main` = a merge SHA, eltérésnél stop; deploy közben senki ne pusholjon a mainre. (3) A D5 előtt a tisztaság- és sablon-ellenőrzés újra; ha a telekom kapuja elbukik, az erste nem megy. Kézi próba nem kell, a layout ellenőrizetlensége maradék kockázat.
**Jóslat:** a mentési utak és a szerver érintetlenek; `npm ci` nem fut (a bélyeg = a lockfile hash-e mindkét tenanton); maint ~1 s tenantonként; restart +1.

### Lépések
- [x] D1 pre-flight (csak olvasva, Box B, 11:4x UTC): mindkét HEAD `8f1bd85` (6.139.0), 0 tracked módosítás, `templates/` tiszta, nincs `.next-old`/`.next-build`; a telepített `mm6-deploy` (`c3438a49…`) és `mm6-maint` (`cb1e6d8d…`) azonos a repóéval; `node_modules/.mm6-lock-sha` = a lockfile hash-e (`7138f573…`) mindkét tenanton; / 61%, 2092 MB elérhető; pm2 online, restarts 5/5; Node v24.22.3; error.log: telekom 0 sor, erste 6 sor (az utolsó 02:07 UTC-s); a telekom külső sablon-ujjlenyomata `74b3c043` (`cd html && find . -type f | sort | xargs md5sum | md5sum`).
- [x] D2 helyben (`b2b5462`; a `8839df1` csak a verziót és a CHANGELOG-ot írja): `tsc` 0; lint 0 hiba; `npm test` 140 fájl / 1356 zöld (integrációval).
- [x] D3 merge a main-be (`--no-ff`, `git add` nélkül, `f45fddd`; a merge fája `adb3e9c…` = az ág csúcsáé, `d2ad34c`), push `b255edd..f45fddd`. A fő checkout két untracked fájlja (más session munkája) érintetlen, és nincs a pushban.
- [x] D4 `mm6-deploy telekom` (11:39:09–11:39:55 UTC). Előtte a boxról `git ls-remote origin main` = `f45fddd`, az ujjlenyomat `74b3c043`. Eredmény: rc 0, `npm ci` nem futott, a 120 MB-os őr nem lőtt (min. 861 MB elérhető), maint ~1 s. Kapu: HEAD `f45fddd`, 6.140.0, pm2 online, restarts 5→6, `/login` 200 (a publikus is), `/_next/image` 404, error.log 0 sor (változatlan), nincs `.next-old`/`.next-build`, 0 tracked módosítás, ujjlenyomat `74b3c043` (változatlan). Share oldalt nem kértem le (view countot írna).
- [x] D5 `mm6-deploy erste` (11:40:33–11:41:22 UTC). Előtte újra: `ls-remote` = `f45fddd`, 0 tracked módosítás, `templates/` tiszta, nincs maradék. Eredmény: rc 0, `npm ci` nem futott, a 120 MB-os őr nem lőtt (min. 924 MB elérhető), maint ~1 s. Kapu: HEAD `f45fddd`, 6.140.0, pm2 online, restarts 5→6, `/login` 200 (a publikus is), `/_next/image` 404, error.log 6 sor (változatlan), nincs maradék, `templates/` = `8f1bd85` (0 eltérő fájl). Utána a telekom `/login` is 200 (helyi és publikus), restartja 6 maradt.
- [x] Rögzítés: ez a szakasz, az infra-map Box B sora, a spec (Drive, `REBUILD_SPEC.md`) §6.4 jelölője: „not deployed yet” → „6.140.0, live on both tenants since 2026-11-27” (a Drive-másolat `cmp`-vel azonos).

**Élő:** 6.140.0 (`f45fddd`) mindkét tenanton, 2026-11-27 11:39 UTC (telekom) / 11:41 UTC (erste). Deploy-logok: `/root/mm6-rollback/d1400-<tenant>-*.log` (+ `.mem`). Böngészős próba sem helyben, sem az élőn nem volt: a fejléc méretét és igazítását senki nem nézte meg (maradék kockázat, a CA és a Codex elfogadta). Opcionális (a CA szerint, nem kapu): Robi megnyit egy többverziós és egy MC nélküli kreatívot.

**Nyitva Robinak:** a `creatives.banner_version` (kézzel írt) és a fájlnév `_nN`-je két forrás ugyanarra a released versionre. A fejléc most az `_nN`-t mutatja; `_nN` nélküli fájlnál „n1”-et.

**Rollback:** elbukó build → semmi nem változott, a régi build szolgál ki (`git -C /var/www/mm6-<t> reset --hard 8f1bd85`). Nem jön fel → maint marad, `.next-old` vissza, reset `8f1bd85`, `pm2 restart`, `/login` 200, maint off. Siker után → `git revert -m 1 <merge>`, push, deploy.

## 2026-11-30 — Share oldal: a szűrőinput opciókat kínál (MC-k, kulcsszavak) (ÉPÜL; Robi: „Igen, javaslat szerint”; ág `claude/share-filter-autocomplete-0d39da`, a main `90af4df`-ből)

Robi kérése (2026-11-29): „kéne nekem egy feature ide a filter inputba ha belekattintok akkor listázza ki az MC-ket ami a shareben van (amire lenne lehetőség filterezni) meg a kulcsszavakat amire értelme lenne filterezni, mint egy opciókat kínáló auto complete”. Képernyőkép és a kérdések a megosztott jegyzetmappában (`share-filter-autocomplete-kerdesek-2026-11-29.md`).

**Megfigyelve (2026-11-29, kód + élő DB csak olvasva):**
- A szűrő a `ShareGallery.tsx` inputja; a `searchFieldsByKey` építi a mezőket (mátrix: `mc` = `mc{szám}{variáns} {pmmid}`, `audience`/`topic` kulcs, `free`; kreatív: `mc`, `free` a fájlnévből, brand, product, type, template, `visualKeyword`, comment, formátum, méret, mappanév), a `parseSearchQuery` szűr.
- A képernyőképes share (`g8PNWX9U5iMM`): 19 kreatív, MC412a és MC413a, mindegyik `SZA`, 10 méret, nincs visualKeyword. Erste share-ek kreatívjain 1121-ből 245-ben van `visualKeyword`; 5 share hordoz mátrix-üzenetet (audience/topic kulcsok, pl. `HK_wlav`).
- A share felülete csak az MC-t és a fájlnevet mutatja; a többi mező a nyilvános payloadban van és kereshető.
- Mellékes, nem javítom itt: az assetek (`a-{id}`) nincsenek a `searchFieldsByKey`-ben, így bármilyen szűrő elrejti az összes assetet.

**Touches:** a share oldal szűrőinputja (`src/app/share/[id]/ShareGallery.tsx`), új tiszta helper `src/lib/share-filter-suggestions.ts`, új komponens `src/app/share/[id]/ShareFilterInput.tsx`; a `search-query.ts` nyelve nem változik (a `tokenize` exportot kap). Dokumentum: REBUILD_SPEC §6.10 (Drive, 2026-11-27) a share oldalt még bal oldali sávval írja le, a szűrőről nem szól; szemantikai modell, ami lefedné, nincs. A „keywords” szó a projektben a Settings → Keywords listákat jelenti; itt a snapshot kulcsszó-jellegű mezőit értem rajta (Robi jóváhagyta).

**Döntések (Robi, 2026-11-30: „Igen, javaslat szerint”):**
- Opciók: MC (`mc:412a`), `a:` audience-kulcs, `t:` topic-kulcs, a kreatív `visualKeyword`-je és a product. Méret nem (arra a Size pill). Csak az az opció jelenik meg, ami szűkít: legalább egy, de nem minden elemre illik. A belső nevek így láthatók: rendben.
- Gépelés közben a lista a gépelt szóra szűkül.
- A választás a gépelt szót cseréli, különben szóközzel hozzáfűz (= ÉS); `OR`-t nem tesz be magától.
- Darabszám opciónként a teljes share-en (mint a Size pill).

**Door:** kétirányú (`git revert`), csak kliens, nyilvános oldal, csak a snapshotban már meglévő adat. Nincs séma, route, MCP, szerver. Planning review nem kell.

**Jóslat:**
- Változik: fókuszra/kattintásra lenyílik a lista, csoportonként (MC, Audience, Topic, Product, Keyword), darabszámmal; gépelésre szűkül; kattintás vagy ↓/↑ + Enter beírja a tokent; Escape és kívül-kattintás zár.
- Nem változik: a szűrés eredménye ugyanarra a szövegre; az URL `?q` ugyanúgy frissül, mint gépeléskor; a Size és a Commented only; Enter kijelölés nélkül nem csinál semmit.
- A darabszám a rács `parseSearchQuery`-jével számol, így egy opció száma = ahány elemet a rács mutatna, ha csak az a token állna a szűrőben.
- Ismeretlen: a hosszú topic-kulcsok szélessége a listában (truncate + title).

**Seam:** a helper (`tests/unit/share-filter-suggestions.test.ts`) és a `ShareFilterInput` komponens (`tests/components/share-filter-input.test.tsx`, a meglévő `dom.ts` kerettel). Piros előbb.

**Szeletek:**
- [x] S1 Helper + piros-zöld tesztek: opciók a forrásokból, darabszám, szűkítő szabály, sorrend, idézés, gépelt szóra szűkítés, már beírt token kihagyása, a választás beillesztése.
- [x] S2 `ShareFilterInput` (combobox: listbox aria, ↓/↑/Enter/Escape, kívül-kattintás) + komponensteszt; bekötés a `ShareGallery`-be; `component-inventory.md`.
- [x] S3 tsc, lint, `npm test`; böngésző egy helyi share-en (`dev:erste`, csak nézve); review-szakasz; bump-javaslat (minor), nem alkalmazva.

**Review (2026-11-30)**

*Ami elkészült* (`claude/share-filter-autocomplete-0d39da`):
- `src/lib/share-filter-suggestions.ts`: `filterSuggestions` (opciók és darabszám a rács `parseSearchQuery`-jével; csak 0 < n < összes; sorrend MC → Audience → Topic → Product → Keyword, az MC szám szerint), `suggestionsForInput` (a gépelt szóra szűkít, a már beírt tokent kihagyja), `insertSuggestion` (a gépelt szót cseréli, különben hozzáfűz). A `search-query.ts`-ben a `tokenize` exportot kapott, a viselkedése nem változott.
- `src/app/share/[id]/ShareFilterInput.tsx`: a régi input-blokk ugyanazokkal a classokkal, plusz combobox (`role="combobox"`, listbox, `aria-activedescendant`), ↓/↑/Enter/Escape, blurre zár, a lista `mousedown`-ja nem veszi el a fókuszt; Enter csak kijelölt opciót ír be. `ShareGallery`: `filterOptions` memo a mátrix-elemekből és a kreatívokból; az assetek csak az egészbe számítanak.
- `component-inventory.md`: a `share-gallery__suggestions` család.

*Piros előbb:* a helper-teszt (15) és a komponensteszt (8) a modul, illetve a komponens hiányában piros volt; az implementáció után elsőre zöld.

*Ellenőrzés:* `npx tsc --noEmit` 0 hiba. `npm run lint` 0 hiba, 136 warning (ugyanannyi, mint a 6.140.0-n; a `ShareGallery.tsx` 6 warningja azonos a main-ével). `npm test` (integrációval, `mm6-test-pg`): 142 fájl, 1379 teszt zöld (a 6.140.0-n 140 / 1356; +2 fájl, +23 teszt).

*Böngésző* (helyi `dev:erste`, 6001, az élő DB-n, csak nézve): az archivált `i2RmgaXzFWa6` share-en, mert archivált share-nél a `view_count` nem nő, így DB-írás nem volt. Kattintásra MC (`mc:1a`–`mc:1e`, 4-4) és Audience csoport; a mindenhol azonos topic nem jön fel; `a:VAL_adaptive` 8, mert a `-targeted`-et is fogja, ahogy jósoltam. „inda” → 2 opció, a rács élőben 8 elemre szűkül; kattintás → `a:VAL_indamedia-targeted `, a rács 4 elem, az URL `?q=` követi. Escape zár, ↓ nyit és jelöl, Enter beír. Sötét témában a lista az input felületét, szövegét és keretét kapja (computed style-lal nézve, a panel rejtett volt). A tile-ok „render failed”-je: az archivált share-t a render-route elutasítja, ez nem ennek a változásnak a hatása.

*Jóslat és eredmény:* a megjósolt változások teszttel és böngészőben igazolva. Ami nem változik: a `search-query.test.ts` 43 tesztje zöld; a Size és a Commented only kódja érintetlen. A lista legalább az input szélessége, legfeljebb `sm:max-w-lg`; a teszt-share-ben nem kellett vágni. Hosszú topic-kulcsot böngészőben nem láttam.

*Amit a böngésző megmutatott (Robi dönt):* egy második MC választása ÉS-sel fűződik, és 0 találatot ad (`a:VAL_indamedia-targeted mc:1b` → „Nothing in this share matches”). A darabszám a teljes share-re szól, nem az aktuális szűrőre, így ezt nem jelzi előre. Két út: (a) a darabszám az aktuális szűrővel együtt számol, és a 0-s opció elmarad; (b) azonos fajtájú token (MC után MC) `OR`-ral fűződik.

*Mellékes, nyitva:* az assetek (`a-{id}`) nincsenek a `searchFieldsByKey`-ben, így bármilyen szűrő elrejti az összes assetet (a main-en is így van). Az URL `q`-ja a választás utáni szóközt is viszi (`q=mc:412a+`): ártalmatlan. A REBUILD_SPEC §6.10 a szűrőt nem írja le; nem szerkesztettem.

*Önellenőrzés a terv ellen* (kétirányú ajtó, kis blast radius): a diff a négy döntést valósítja meg: 2 új forrásfájl, a `ShareGallery` bekötése, egy `export` a `search-query.ts`-ben, 2 tesztfájl, a tesztkeret `scrollIntoView`-pótléka, inventory, todo. Nem kért dolog nincs benne.

*Bump-javaslat (nem alkalmazva):* `6.140.0` → `6.141.0` (minor: új, látható funkció a nyilvános share oldalon).

*Nyitott:* bump, merge, push és deploy csak Robi szavára.

**S4 — a darabszám az aktuális szűrővel számol (Robi, 2026-11-30: „Count with the filter”)**

A böngészőben látszott: egy második MC ÉS-sel 0 találatot ad, és a teljes share-re szóló darabszám ezt nem jelzi. Döntés: az opció száma az, amit a rács a választás UTÁN mutatna, és ami nem változtat az eredményen (0 vagy ugyanannyi), az nem jelenik meg.
- **Jóslat:** üres szűrőnél ugyanaz, mint eddig (0 < n < összes). `mc:412a ` után a többi MC eltűnik (ÉS-sel 0); `mc:412a OR ` után a többi MC újra ott van, az unió darabszámával. A gépelt szót a szám már lecseréltnek veszi. A Size és a Commented only szűrőt is beszámítja, mert a rács is: a gallery a `filtered`-et két lépésre bontja (Size + Commented → szöveg), és a javaslatok a köztes halmazon számolnak. Egy szűrő forrása így is egy marad.
- **Seam:** ugyanaz a két tesztfájl; a helper `filterSuggestions(sources, input)` lesz, a komponens a forrásokat kapja, nem a kész listát.
- [x] S4 piros tesztek → helper → komponens → gallery; tsc, lint, `npm test`; böngésző; commit.

**Review S4 (2026-11-30)**

*Ami változott:*
- `share-filter-suggestions.ts`: a `filterSuggestions(sources, input)` most a gépelt szóra szűkít és kihagyja a már beírt tokent (a `suggestionsForInput` megszűnt, beleolvadt). A darabszám a `insertSuggestion(input, token)` szűrővel számol. Az opció elmarad, ha 0-t adna, vagy ha ugyanannyit, mint a szűrő a gépelt szó nélkül. Új export: `shareFilterMatches(input)`, a rács szöveges szűrője (üres szöveg mindent megtart; különben a mező nélküli elem kiesik). A rács és a darabszám ugyanezt hívja, így nem térhetnek el.
- `ShareFilterInput`: `suggestions` helyett `sources` jön; a listát csak nyitott állapotban számolja.
- `ShareGallery`: `filterSourceByKey` (elemkulcs → mezők + facetek, asset: `fields: null`); a `filtered` két lépés lett: `narrowed` (Size + Commented only), majd a szöveg `shareFilterMatches`-szel. A rács viselkedése nem változott (a szűrők felcserélhetők, a sorrend megmarad).

*Piros előbb:* a helper-teszt 6 új esete piros volt (`mc:412a ` után még ott volt `mc:413a` stb.); utána 18/18 zöld, plusz 2 teszt a `shareFilterMatches`-re. A komponensteszt valódi forrásokból számol (9 teszt, köztük „`mc:412a ` után csak a szűkítő audience-ek”).

*Ellenőrzés:* `npx tsc --noEmit` 0 hiba. `npx eslint .` 0 hiba, 136 warning (változatlan). `npm test` (integrációval): 142 fájl, 1385 teszt zöld (S3 után 1379; +6).

*Böngésző* (helyi `dev:erste`, archivált `i2RmgaXzFWa6`, csak nézve; a `.env.local` link és a `launch.json` utána törölve): üresen ugyanaz, mint S3-ban (MC 4-4, audience 8/4). `mc:1b ` után üres a lista (egy MC-n belül minden audience és topic azonos, semmi nem szűkít): az S3-ban látott ÉS-csapda (`a:VAL_indamedia-targeted mc:1b` → 0) már nem kínálható. `mc:1c OR ` után a többi MC 8-cal (unió), `a:VAL_adaptive` 12; az `a:VAL_indamedia-targeted` nem jön, mert az 1c pont az, az unió nem változtatna. `a:VAL_indamedia ` után `mc:1c` 4, `mc:1d` 4, `a:VAL_indamedia-targeted` 4. `mc:1` + ↓↓↓ + Enter → `mc:1c `, az URL `q` követi, a rács 4. Size 300x250 bejelölve: a rács 5, az opciók 1-1 (MC), 2/1 (audience): a Size beszámít. Szerverhiba nincs; a konzol 404-ei az archivált share render-hívásai (ismert, S3).

*Jóslat és eredmény:* minden megjósolt pont teljesült. Nem jósoltam meg: `OR` után a mindenhol azonos topic is feljön (`t:VAL_benefit_… 20`), mert az unió az egész share-re bővít, ami változás. Szabály szerint helyes, de lényegében „szűrő törlése”; ha zavar, egy sor a helperben (`count === sources.length` → kihagy), Robi dönt. Egy pontosan beírt token (`mc:1c` szóköz nélkül) nem kínálja önmagát, mert már a szűrőben van (S1 óta így).

*Önellenőrzés a terv ellen:* a diff a helperre, a komponensre, a gallery bekötésére és a két tesztfájlra szorítkozik; séma, API, más oldal nem változott. Nem kért dolog nincs benne.

*Bump-javaslat (nem alkalmazva):* továbbra is `6.140.0` → `6.141.0` (minor), S1–S4 együtt.

**S5 — OR után a mindent visszahozó opció elmarad; az assetek szűrhetők (Robi, 2026-11-30: „1 ok rejtsük el”, „régi hibát is javítsuk”, „verzió emelés ok”)**

- **Touches:** a share oldal szűrője (`share-filter-suggestions.ts`, `ShareGallery`), új `share-filter-sources.ts`. Szemantikai modell nincs; a REBUILD_SPEC §6.10 a szűrőt nem írja le.
- **Door:** kétirányú, csak UI, a nyilvános share oldalon; séma és API változatlan. A bump csak a `package.json`-ban és a CHANGELOG-ban.
- **Gyökérok (asset):** a szűrő mezőit a gallery `searchFieldsByKey`-je adta, csak mátrix-elemekre és kreatívokra; az assetek a 6.124.0-ban (`4234af0`) kerültek a share-be, ebbe a térképbe nem, így minden szűrőszöveg kiejtette őket. **Mechanizmus-javítás:** egy builder minden elemfajtára (`shareFilterSources`), és a `SuggestionSource.fields` kötelező: egy kimaradt fajta típushiba, nem csendben eltűnő tile. A `shareFilterMatches` üres/nem üres különbsége csak a mező nélküli assetek miatt kellett, ezért megszűnt; a rács és a darabszám ugyanazt a `parseSearchQuery`-t futtatja ugyanazokon a mezőkön.
- [x] S5a piros teszt (`mc:520b OR ` → `SZA 4` még ott volt) → a helper kihagyja a `count === sources.length` opciót.
- [x] S5b piros teszt (`share-filter-sources.test.ts`, a modul hiánya) → a mátrix- és kreatív-mezők változatlanul átköltöztek, az asset mezői: fájlnév, brand, product, type, visualKeyword, comment, formátum, méret (a kreatívéval azonos körből; MC, template, mappa nincs neki). Facetek: product, keyword.
- [x] S5c bump `6.140.0` → `6.141.0` (Robi: „verzió emelés ok”), CHANGELOG `[6.141.0]` (Added: a szűrő-javaslatok; Fixed: az assetek szűrése).

**Review S5 (2026-11-30)**

*Ellenőrzés:* `npx tsc --noEmit` 0 hiba. `npx eslint .` 0 hiba, 136 warning (változatlan). `npm test`: 143 fájl, 1387 teszt zöld (S4 után 142 / 1385; +1 fájl, +5 új teszt, −3 a megszűnt `null`-mező-ágra).

*Böngésző* (saját `next dev` a worktree-ből, 6011-en, mert a 6001-et egy másik session szervere fogta; archivált `i2RmgaXzFWa6`, csak nézve; a `.env.local` link és a `launch.json` utána törölve): `mc:1c OR ` után a minden elemen lévő topic már nem jön fel; `a:VAL_adaptive` 12, a választás után a rács 12; üresen 20.

*Amit nem néztem böngészőben:* assetes share-t. Az élő DB-ben egy van (`mn5VT7e_TfO8`, Erste, 3 asset), és nem archivált, így a megnyitása `view_count`-ot írna. Az asset-javítást a `share-filter-sources.test.ts` igazolja (a rács ugyanazt a mapet és predikátumot használja). Ha Robi megnyitja, ott látszik élőben.

*Jóslat és eredmény:* a megjósolt változások teszttel igazolva; a komponensteszt mintájába egy 4. elem kellett, mert a 3 elemes mintában az `mc:412a OR mc:413a` mindent visszahozott, és az új szabály szerint helyesen eltűnt.

*Önellenőrzés:* a diff a helperre, az új builderre, a gallery bekötésére, három tesztfájlra, a `package.json` verziójára és a CHANGELOG-ra szorítkozik. Nem kért dolog nincs benne.

*Nyitott:* merge, push és deploy csak Robi szavára.

## 2026-11-30 — 6.141.0 deploy (share oldal: szűrő-javaslatok, szűrhető assetek) (TERV; Robi: „Plan the deploy”)

**Ami kimegy** (élő mindkét tenanton: 6.140.0, `f45fddd`; a `90af4df` csak docs): a `main` `b048198` (merge, `--no-ff`), kitolva `90af4df..b048198`. Benne `f4ad507` (S1–S3: szűrő-javaslatok), `d52b1e7` (S4: darabszám a szűrővel), `51064e0` (S5: OR után a mindent visszahozó opció elmarad; az assetek szűrhetők; 6.141.0, CHANGELOG). Csak `src/app/share/[id]/` (kliens) és `src/lib/` (`share-filter-suggestions.ts` új, `search-query.ts`: a `tokenize` exportot kapott), teszt, docs. A lockfile, a `templates/`, a `deploy/`, a `next.config.ts`, a `db/` és a `src/app/api/` változatlan a `90af4df` óta: nincs `npm ci`, nincs migráció. A share oldal szerveroldala (`page.tsx`, a `view_count`) érintetlen.
**Touches:** a fenti S1–S5 szakasz (Share oldal: a szűrőinput opciókat kínál, 2026-11-30). A REBUILD_SPEC (Drive, a fájl 2026-11-27-es) §6.10 a share szűrőjét nem írja le, és a share-kód azóta (ma) változott; szemantikai modell nincs. Eltérés a specen belül: a §6.10 szerint az archivált share kiszolgálódik, csak a view nem számít (a kód is ezt teszi), a §6.10b szerint „the public link won't work anyway”. Ez doksi-eltérés, nem ennek a deploynak a része.
**Door:** kétirányú (`git revert -m 1 b048198`, push, deploy). Blast radius: mindkét tenant nyilvános share oldalának szűrője (csak olvasó oldal, mentési út nincs benne). Látható viselkedésváltozás a rácsban: assetes share-en a szűrőszöveg már nem rejti el az asseteket (az élő DB-ben egy ilyen share van, erste).
**Jóslat:** `npm ci` nem fut (a bélyeg = a lockfile hash-e); maint ~1 s tenantonként; restart +1; a share route-ok válaszolnak; az archivált share megnyitása nem ír (`view_count` változatlan).
**Planning review:** `~/agent-bus/requests/20261130-1226-mm6-6.141.0-deploy.md`. CA: OK with changes (beépítve: Next-verzió a D1-ben, ~5 perc a D4 után, memória a D5 előtt, kötelező D6, egy sor Robinak az assetes share-ről; a facetek csak a snapshotból jönnek, a `comment` és a `driveFolderName` csak szabad szöveg marad). Codex: OK with changes (beépítve: HEAD-őr a pull után, a share-200 kérdése Robinak, D6 kötelező, a review-rekordok egyeztetve, a spec dátuma).

### Lépések
- [x] D1 pre-flight (csak olvasva, Box B, 11:27 UTC): mindkét HEAD `f45fddd` (6.140.0; ez a rollback-pont), 0 tracked módosítás, `templates/` tiszta, nincs `.next-old`/`.next-build`; a telepített `mm6-deploy` (`c3438a49…`) és `mm6-maint` (`cb1e6d8d…`) azonos a repóéval; `.mm6-lock-sha` = a lockfile hash-e (`7138f573…`) mindkét tenanton, és = a helyi lockfile-é; / 61%, 2155 MB elérhető; pm2 online, restarts 6/6; Node v24.22.3; error.log: telekom 0 sor, erste 0 sor; a telekom külső sablon-ujjlenyomata `74b3c043`. A CA kérésére: `node_modules/next` 16.4.5 mindkét tenanton (a floor-on), Node v24.22.3.
- [x] D2 helyben: `tsc` 0; lint 0 hiba / 136 warning; `npm test` 143 fájl / 1387 zöld (integrációval) az `51064e0`-n, amelynek fája = a `b048198`-é. Böngésző: helyi dev az archivált erste share-en (S4, S5 review).
- [x] D3 merge a main-be (`b048198`, `--no-ff`) és push `90af4df..b048198` (Robi: „Merge into main”, „Push main”). A fő checkout két untracked fájlja (más session munkája) nincs benne. Ez a tervszakasz a deploy előtt nem kerül a mainre, hogy a deploy SHA `b048198` maradjon.
- [x] D4 `mm6-deploy telekom` (Robi: „Exception, go telekom”; 11:35:02–11:36:06 UTC). Előtte a Macről és a boxról is `ls-remote origin main` = `b048198`, HEAD `f45fddd`, 0 tracked, nincs maradék, error.log 0 sor, restarts 6, ujjlenyomat `74b3c043`. Eredmény: rc 0, `npm ci` nem futott, a 120 MB-os őr és a HEAD-őr nem lőtt (min. 670 MB elérhető), maint ~1 s. Kapu: HEAD `b048198`, 6.141.0, pm2 online, restarts 6→7 (az erste 6 maradt), `/login` 200 (helyi és publikus), `/_next/image` 404, `/share/<nem létező id>` 404, error.log 0 sor (változatlan), nincs `.next-old`/`.next-build`, 0 tracked módosítás, ujjlenyomat `74b3c043` (változatlan). A telekom share-200 kaput Robi kivétellel engedte el („Exception”): a `ShareGallery` renderét az erste archivált share-e és a D6 bizonyítja. Napló: `d1410-telekom-20261130-113502.log` (+ `.mem`), az infra-map rollback-mappájában. Utána 5 perc (11:41 UTC): telekom és erste error.log 0 sor, a telekom restartja 7 maradt (uptime 320 s), 1987 MB elérhető. Hogy jött-e közben valódi kliensforgalom, nem tudom: az nginx-naplóban erre szűrve 0 találat volt, de a szűrő a naplóformátumot nem ellenőrizte.
- [x] D5 `mm6-deploy erste` (Robi: „Go erste”; 11:42:40–11:43:44 UTC). Előtte: `ls-remote` = `b048198` (Mac és box), HEAD `f45fddd`, 0 tracked, `templates/` tiszta, nincs maradék, error.log 0/0, a telekom restartja 7 maradt, 2241 MB elérhető, nem futott `next build`; az archivált `i2RmgaXzFWa6` `view_count` 1. Eredmény: rc 0, `npm ci` nem futott, a 120 MB-os őr és a HEAD-őr nem lőtt (min. 782 MB), maint ~1 s. Kapu: HEAD `b048198`, 6.141.0, pm2 online, restarts 6→7 (a telekom 7 maradt), `/login` 200 (helyi és publikus), `/_next/image` 404, `/share/<nem létező id>` 404, `/share/i2RmgaXzFWa6` 200 (helyi és publikus; a HTML-ben ott a `share-gallery__search` combobox), a `view_count` utána is 1, error.log 0 sor, nincs maradék, 0 tracked, `templates/` = `90af4df` (0 eltérő fájl). Utána a telekom `/login` is 200 (helyi és publikus). Napló: `d1410-erste-20261130-114240.log` (+ `.mem`).
- [x] D6 Chrome, publikus erste `/share/i2RmgaXzFWa6` (nem ír; a `view_count` utána is 1): kattintásra kinyílik a lista (`mc:1a`…`mc:1e` 4-4, `a:VAL_adaptive` 8, `a:VAL_indamedia` 8 …); `mc:1c OR ` után csak MC- és Audience-csoport marad, topic-opció nincs, és egyik opció sem hozza vissza mind a 20 elemet. Mellékmegfigyelés, nem ennek a kiadásnak a hibája: az archivált share csempéi „render failed”-et mutatnak, mert a `/api/render/public`, a `/previews` és a `/comments` 404-et ad archivált share-re (`share.archivedAt !== null`, szándékos; a render-route utoljára 6.27.2-ben változott). A spec §6.10 szerint az archivált link kiszolgálódik, csak a view nem számít; azt nem írja le, hogy a renderek elmaradnak.
- [x] Rögzítés: ez a szakasz és az infra-map Box B sora (6.141.0). A docs-commit a mainre és a push Robi szavára vár. Robinak: az assetes erste share (`mn5VT7e_TfO8`) szűrése láthatóan másképp viselkedik, mert a szűrőszöveg már nem rejti el az asseteket.
- Nem része ennek a deploynak: a Node-20 rollback-mappák takarítása (12-01-től esedékes, külön go).

**Rollback:** elbukó build → semmi nem változott, a régi build szolgál ki (reset a D1 HEAD-jére). Nem jön fel → maint marad, `.next-old` vissza, reset, `pm2 restart`, `/login` 200, maint off. Siker után → `git revert -m 1 b048198`, push, deploy.

**Élő:** 6.141.0 (`b048198`) mindkét tenanton, 2026-11-30 11:36 UTC (telekom) / 11:43 UTC (erste). Rollback-pont `f45fddd` (6.140.0).

## 2026-11-30 — Share `q8kqU1xunZ2L`: a főcímek a szűrő listájában (adatjavítás, KÉSZ; Robi: „list here in the dropdown the headlines too … do it yourself now groupped by mc and copy to same mc”, „Into visual keyword (Recommended)”)

**Mit:** a share 113 statikus kreatívja (Erste, 19 MC) `visual_keyword`-öt kapott: az MC főcímét, a képről olvasva, az MC minden méretén ugyanazt. Mellé `image_text` (a képen álló szöveg) és `image_description`, szintén MC-nként egy olvasásból, minden méretre másolva. Kód nem változott, nincs deploy, nincs verzióemelés.
**Touches:** `creatives.visual_keyword` / `image_text` / `image_description` / `image_read_at` / `image_read_model` adat, és a share snapshotja (`share_galleries.metadata`). A share szűrője a `visual_keyword`-öt kulcsszóként kínálja (6.141.0). Szemantikai modell nincs. Vállalt kompromisszum (Robi): a `visual_keyword` ezeken a sorokon a főcímet hordozza, nem a vizuál kulcsszavait.
**Door:** kétirányú. Előtte mind a 113 soron üres volt mind az öt mező, a verzió 1; rollback = a mezők NULL-ra a lenti id-listán, a before-értékek az `audit_log`-ban.

- [x] Főcím-szabály: a legnagyobb sor, kivéve ha az a termék neve („Személyi kölcsön”, „Munkáshitel”), akkor az üzenetsor. 291b-nél a „Hitelválasztó” maradt (az eszköz neve, nem termék). A 130a/130b videó: a képkockákról, az üzenet első mondata („Céljaid elérésében bárhol, bármikor segítünk!”). Egyforma főcím: 289b = 289c, 330b = 330c, 130a = 130b; így 16 különböző opció.
- [x] Írás 1 (`visual_keyword`): egy tranzakció, verzió-ellenőrzéssel (`updateCreative`, 1→2), soronként audit (`userId` null, mint a manifest-importnál). 113 sor, 12:04 UTC.
- [x] Írás 2 (`image_text`, `image_description`): MC-nként a 1080x1080-as méretről olvasva (102a: 1200x1200; videók: 8 képkocka), az MC többi méretére másolva; `image_read_model = claude-mc-copy` (új címke: Claude olvasta, egy méretről, másolva). Kivétel: a 146a `image-only` fájlján nincs szöveg, az saját értéket kapott („Nincs szöveg a képen.”). Verzió 2→3, egy tranzakció, audit. Ismert pontatlanság a másolásból: a kisebb méreteken (pl. 300x250) van egy „Érdekel” gomb, ami a négyzetes méreten nincs, így a szövegükből hiányzik.
- [x] Share-frissítés kétszer (a GET-előnézet előtte: 0 csere, 0 MC, csak ezek a mezők változnak), `refreshShare` + audit, mint a POST route. `view_count` 10 maradt, a share-t nem nyitottam meg. Ellenőrzés a share saját kódjával a snapshoton (`shareFilterSources` + `filterSuggestions`): üres szűrőnél 16 főcím jön darabszámmal, „felúj” → 2 opció.
- Rollback-lista (creative id-k): a session scratchpadjában `headlines-rollback-ids.txt`; ugyanez az `audit_log`-ból: `entity_type='creatives'`, 2026-11-30 12:04:33 és 12:08 UTC körül.
- Mellékmegfigyelés, nem javítottam: a `creative-manifest.ts` élő írása nem emeli a `version`-t, pedig a `visual_keyword` és a `copy_keyword` a szerkesztőből is írható; egy import előtt megnyitott szerkesztő mentése így felülírhatja az importált kulcsszavakat. Ellenőrizni kell, hogy a szerkesztő minden mezőt küld-e.

## 2026-11-30 — A többi Erste share: a főcímek a szűrő listájában (adatjavítás, egy nyitott döntéssel; Robi: „do the same for the other shares too”)

**Mit:** a q8kq utáni minden Erste share kreatívjai közül az üres `visual_keyword`-ű 748 sor (98 fájl-tő, 33 share-ben) megkapta a főcímet; ahol a képszöveg és a leírás is üres volt (32 sor), azt is. Kód nem változott, nincs deploy, nincs verzióemelés.
**Touches:** ugyanaz, mint a q8kq-nál (`creatives.visual_keyword` / `image_*`, `share_galleries.metadata`). Szemantikai modell nincs.
**Door:** kétirányú. A before-értékek az `audit_log`-ban: `entity_type='creatives'`, 2026-11-30 12:48:54 UTC, 768 sor (736 kulcsszó + 32 olvasás), a creative id-k 17371–18359 között; a share-frissítések `entity_type='share_galleries'`, 12:52:56–12:53:02 UTC, 24 sor.

- [x] Csoportosítás fájl-tő szerint (fájlnév a `_WxH` előtt), nem MC szerint: egy MC-számon verziónként más kampány fut (pl. 289c n3 diákszámla vs. a q8kq-beli munkáshitel). A főcím-szabály a q8kq-é: a legnagyobb sor, termék neve helyett („Személyi kölcsön”, „Most Személyi Kölcsön”, „Kiemelt személyes vagyonkezelés”) az üzenetsor; eszköznév marad („Jelzáloghitel kalkulátor”, „Lakáshitel Kalkulátor”, mint a „Hitelválasztó”). A 411/416 „A VÁLTÁS FELSZABADÍT” a HTML5-forrás szerint kisbetűs („A váltás felszabadít”), csak a CSS teszi nagybetűssé; így írtam.
- [x] Olvasás a szöveg nélküli 32 sorra: képek (102a n1, 411a népszabadság n2, 419a–d, 420a n2), videók képkockáiról (417a Wizz Air, 420b animált n2), HTML5 csomagok a ZIP `index.html`-jéből, kettőt helyben renderelve ellenőrizve (411b, 420b html5). `image_read_model = claude-mc-copy`.
- [x] Írás: egy tranzakció, soronként verzió-ellenőrzés a listázott verzióra, csak üres mezőre, audit. Száraz futás előtte (748 sor, minden feltétel teljesült).
- [x] Share-frissítés 24 share-en, mindegyiknél előbb snapshot↔élő mező-diff és csere-előnézet: 19-nél csak a most írt mezők (és a korábbi kepleltar-olvasások) különböztek; 5-nél még láthatatlan vagy javító mezők is (Drive-mappa neve, amit az oldal úgyis élőben old fel; fájlméret; a 417a hiányzó `1080x1920` mérete). Csere egyiknél sem. `view_count` egyik Erste share-en sem változott.
- [x] Ellenőrzés a share saját kódjával (`shareFilterSources` + `filterSuggestions`): 9 share kínál főcím-opciókat. A többiben minden kreatív főcíme ugyanaz (egykampányos share), ott az opció semmit nem szűkítene, ezért a 6.141.0 szabálya elrejti.
- [x] **A 9 „cserélős” share: csak a főcím-mezők, csere nélkül** (Robi: „nem kell n1 n2”). Ezeken a normál frissítés n1→n2 cserét is hozott volna, ezért nem frissítettem őket: `2814IuKIN7z9`, `DW2ykPl6EeGz`, `rZB-_QslFT4W`, `LNS3nfdXCvhE`, `bDC1JwRPqY0U`, `nySseLd4dGTx`, `se11AoDRketQ`, `WwGnCYArBKVr`, `KrXmeSmdUjUq`. Helyette a snapshot mind a 225 kreatívjába csak a `visualKeyword`, `imageText`, `imageDescription`, `imageReadAt`, `imageReadModel` került át az élő sorból, és csak ahol a snapshotban üres volt. Semmi más nem változott: nincs csere, a `version` és a `generatedAt` maradt. Egy tranzakció, 9 audit sor (`share_galleries`, 2026-11-30 13:17:26 UTC, `headlinesOnly: true`). Ismételt száraz futás: 0 eltérés; `view_count` nem változott. Főcím-opciót most 4 kínál: `2814IuKIN7z9` (16 főcím), `rZB-_QslFT4W`, `LNS3nfdXCvhE`, `nySseLd4dGTx` (2-2). A másik 5 egyfőcímes, ott az opció rejtve marad.
- [ ] **Nyitott, Robi döntése:** `07nTfYNZSuJb` és `WYs4WUUYouoY` 195 kreatívján a `visual_keyword` fájlnév-szelet (pl. `calculator_mockup_auto`), nem üres, ezért nem írtam felül. → Robi D3-ja (lent) szerint felülírható; a kreatív-dialógus tervének 4. szelete viszi.
- Nincs főcím: a 419a–d (Babaváró PMax) képein nincs szöveg, és a mátrix-cellán meg a brief-dián sincs; a 12 sor csak képszöveget („Nincs szöveg a képen.”) és leírást kapott.
- Megfigyelés: a 332b n2 1080x1080-as méretén „Ne add fel **a céljaid**…”, a többi öt méreten „…**az álmaid**…” áll. A tő a többségi szöveget kapta; a kreatív maga következetlen.
- A 302a–e (George-funkciók) főcíme mind az öt variánson „Tőlünk nem csak egy számlát kapsz.” (képen ellenőrizve, ez a nagy sor), így a `v7rV6pDo_1wp` share-ben nincs főcím-opció; a variánsokat az `mc:302a`… opciók választják szét.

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
