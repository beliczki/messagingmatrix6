## 2026-11-23 — Függőség-patch: az `npm audit --omit=dev` találatainak zárása (TERV, Robi jóváhagyására vár)

Kérés: egy másik session adta át. Ez a 2026-11-04-i vizsgálat kis fixe (archív „Archivált 2026-11-22” C), roadmap: TECH-ADÓSSÁG → „npm audit”). Az alapos fix (JSON-méretkorlát, `.max()` a 18 tömbre, alacsonyabb nginx-limit) nem része, csak follow-up.

### Mai állapot (megfigyelve, 2026-11-23, helyben)
- **Az audit most 7 találatot ad, nem 5-öt** (2 high, 5 moderate). A 11-04-i öt mellé két új jött, mindkettő moderate, és mindkettő az MCP SDK (`@modelcontextprotocol/sdk` 1.32.1) függősége:
  - `hono` ≤4.13.15, 5 advisory (helyben 4.13.13);
  - `@hono/node-server` 2.0.0–2.1.5, 2 advisory (helyben 2.1.4).
- Telepítve: zod 4.4.1, body-parser 2.3.0, qs 6.16.0, fast-uri 3.1.8, ip-address 10.7.3, iconv-lite 0.7.2. A `package-lock.json` a 6.128.3 óta nem változott. A zod-ot használó kód (`mcp.ts`, `mcp/tools`, a három `messages/bulk-*` route) sem változott 11-04 óta (`git log`).
- **A hono elérhetősége:** az SDK-ban csak a Node-os `server/streamableHttp.js` és egy példa importálja. Az mm6 két belépőpontja a `server/mcp.js` és a `server/webStandardStreamableHttp.js`. Ezek statikus import-gráfja 18 fájl, és nincs benne hono, express vagy `streamableHttp.js`. Csomag csak öt van benne: ajv, ajv-formats, content-type, zod, zod-to-json-schema. Élesben tehát valószínűleg nem töltődik be. A box bundle-jét nem néztem meg.
- **Szimuláció a lock másolatán** (`npm update … --package-lock-only`, `npm audit --omit=dev --package-lock-only`):
  - **(A) csak az öt csomag:** zod 4.6.7, body-parser 2.4.0, qs 6.17.1, fast-uri 3.1.9, ip-address 10.7.6, iconv-lite 0.7.3 (a body-parser alatt). Ez pontosan a 11-04-i jóslat. Utána **2 moderate marad** (hono, @hono/node-server).
  - **(B) az öt + `hono @hono/node-server`:** ugyanez, plusz hono 4.13.20 és @hono/node-server 2.1.11. Az audit **0 találatot ad**. A lock diffje 60 sor: ez a 9 csomag, plusz a lock gyökér-verziója (6.128.3 → 6.132.0, a `package.json`-hoz igazodik).
- **Engines:** minden célverzió fut a box Node 20.20.2-jén (`@hono/node-server` ≥20, body-parser ≥18, a többi lazább).
- **Frissesség:** a hono 4.13.20 tegnap jelent meg (2026-11-22), a @hono/node-server 2.1.11 2026-11-20-án. Az első javító verziók régebbiek: hono 4.13.16 (11-01), @hono/node-server 2.1.6 (11-02). Az `npm update` a tartomány legújabbját hozza; a régebbit csak `overrides`-szal lehetne rögzíteni, ezt nem ajánlom.
- **A zod-advisory** (GHSA-mrhx-c7xc-m3w5, 2026-10-01): a `$ZodArray` minden hibás elemre külön issue-t gyűjt, plafon és korai leállás nélkül. Ez a hossz-korlát nélküli tömbökre vonatkozik, 4.6.6 javítja.
- **Mérés a zod 4.4.1-gyel** (a `bulk-copy` séma másolata, csupa hibás elem, Node 24, 2 GB heap):
  - 1 MiB: 524 288 issue, +553 MB heap, 742 ms;
  - 4 MiB: 2 097 152 issue, +1556 MB heap, 2,9 s.
  - Ez egyezik a 11-04-i számokkal. Ugyanezt a mérést a frissítés után is lefuttatom: ebből derül ki, hogy a patch tényleg zárja-e a mi sémáinkon az OOM-utat, vagy ahhoz az alapos fix kell.

### Robi döntése (ajánlással)
- **H1:** a hono is bekerüljön? **Ajánlás: igen, (B).**
  - Ugyanaz a mechanizmus: tranzitív patch az SDK tartományán belül.
  - A „kész” feltétele az audit 0.
  - Élesben a hono valószínűleg be sem töltődik, ezért a friss verzió kockázata kicsi.
  - Ha nem: (A), és a 2 moderate marad.

### Terv
**Touches:**
- `package.json`: zod `^4.4.1` → `^4.6.6`.
- `package-lock.json`: 6 (A) vagy 8 (B) csomag, plusz az iconv-lite.
- Alkalmazáskód nem változik.
- Ahol a zod fut: az MCP végpont (`src/app/mcp/route.ts`, `src/lib/mcp.ts`, a toolok `inputSchema`-ja és az SDK), a `src/app/api/mcp/tools` (Settings → MCP leírás `z.toJSONSchema`-val) és a három `messages/bulk-*` route.
- Szemantikai modell nincs. A meaning-dokumentumok (REBUILD_SPEC 2026-09-06, PURPOSE 2026-09-06) nem szólnak a függőségekről, ez megállapítás.
- Forrás: a 2026-11-04-i vizsgálat (archív C) és `~/.agents/standards/dependencies.md`.

**Door:**
- A commit kétirányú (`git revert`).
- A deploy (külön lépés) szintén kétirányú: revert, push, `mm6-deploy`. A lockfile változása miatt a script `npm ci`-t futtat.
- Hatósugár: minden zod-validált bemenet mindkét tenanton. Migráció és adatváltozás nincs.

**Prediction:**
- `npm audit --omit=dev`: 0 találat (B), illetve 2 moderate (A).
- `tsc`, eslint, vitest: ugyanaz, mint a baseline. A baseline most fut a régi függőségekkel, a száma ide kerül.
- Ismeretlen: a zod 4.4 → 4.6 minor emelés változtat-e a típus-inferencián, a hibaüzenetek alakján vagy a JSON Schema kimeneten.
- Ami nem változhat: az MCP `tools/list` válasza (52 tool, `scope: full`), mert az agentek ezt látják. A régi zod-dal már lementettem a baseline-t.

**Seam:**
- `npm audit --omit=dev`.
- A repó saját ellenőrzései.
- Az MCP `tools/list` JSON-ja, régi és új zod-dal összevetve. Scratch-script `InMemoryTransport`-tal, a teszt-DB URL-jével, handler nem fut.
- A zod-memóriamérés a frissítés előtt és után.

**Szeletek:**
- [x] **S1** `npm pkg set dependencies.zod='^4.6.6'`, `npm update zod body-parser qs fast-uri ip-address` (B esetén `hono @hono/node-server` is). Utána `npm audit --omit=dev`, `npm ls` a régi verziók nélkül, és a lock diffje csak a várt csomagokat tartalmazza.
- [x] **S2** `npx tsc --noEmit`, eslint és `npm test` (a `mm6-test-pg` fut), a baseline-hoz mérve. Ugyanitt a `tools/list` diff és a zod-mérés.
- [x] **S3** CHANGELOG az `[Unreleased]` alatt. Verziójavaslat: 6.132.0 → 6.132.1 (patch); a bump csak Robi szavára. Commit a saját ágon: `package.json`, `package-lock.json`, `CHANGELOG.md`, a saját todo-szakasz. Push nincs. Commit előtt rebase a `main`-re, mert egy másik session a todo-t archiválja.
- [ ] **S4** Deploy-terv Robinak, nem futtatom:
  - planning review (CA + Codex) a commit után;
  - push;
  - `telekom`, utána `erste`, mindegyik Robi külön go-jára;
  - a boxon `npm ci` fut (lockfile változott), ezért az idő és a memória is nagyobb lehet;
  - utána a boxon `npm ls zod hono` és `npm audit --omit=dev`, plusz az AGENTS.md „After” lista.

### Eredmény (2026-11-23) — Robi: „Yes, B”
- **S1:**
  - `npm audit --omit=dev` → **found 0 vulnerabilities**.
  - A `package-lock.json` bájtra azonos a szimulált (B) lockkal: 60 soros diff, csak a 9 várt csomag.
  - `npm ls` tiszta. Az új verziók: zod 4.6.7, body-parser 2.4.0, qs 6.17.1, fast-uri 3.1.9, ip-address 10.7.6, iconv-lite 0.7.3 (a body-parser alatt), hono 4.13.20, @hono/node-server 2.1.11.
  - A `package.json`-ban csak a zod sora változott (`^4.6.6`).
- **S2, a repó ellenőrzései** (előtte a régi függőségekkel is lefuttatva, baseline):
  - `tsc --noEmit`: tiszta, előtte és utána is.
  - eslint: 0 hiba, 146 warning; a kimenet bájtra azonos a baseline-éval.
  - vitest: 120 fájl, 1119 teszt zöld, előtte és utána is.
  - A jóslat teljesült. Az ismeretlen (típus-inferencia, hibaüzenet-alak, JSON Schema) nem okozott eltérést.
- **MCP `tools/list`:** a régi és az új zod-dal **bájtra azonos** (52 tool, `scope: full`, 65 308 bájt). Az agentek ugyanazokat a sémákat látják.
- **zod-mérés** (a `bulk-copy` séma másolata, csupa hibás elem, Node 24, 2 GB heap):

  | Törzs | zod 4.4.1 | zod 4.6.7 |
  |---|---|---|
  | 1 MiB | 524 288 issue, +553 MB, 742 ms | 524 288 issue, **+190 MB**, 173 ms |
  | 4 MiB | 2 097 152 issue, +1556 MB, 2,9 s | 2 097 152 issue, **+931 MB**, 713 ms |
  | 10 MiB | (nem mértem) | **OOM**, a folyamat leáll (exit 134) |
  | 4 MiB, `.max(1000)` a tömbökön | (nem mértem) | **2 issue, 0 MB, 1 ms** |

  - **Következtetés:** a 4.6.7 hibás elemenként továbbra is egy issue-t gyűjt a hossz-korlát nélküli tömbön. Kevesebb memóriát és időt visz, de 10 MiB-nál még mindig OOM.
  - Az MCP-t az SDK 4 MiB-ra korlátozza. A 4 MiB-os kérés +931 MB-ot foglal, ez a pm2 `max_memory_restart` értéke (erste 900 MiB, telekom 700 MiB) fölött van, így valószínűleg újraindítást vált ki. Ezt nem mértem a boxon.
  - A REST `bulk-*` route-okat csak az nginx 200M-ja korlátozza, ott az OOM-út nyitva marad.
  - A `.max()` a 4.6.7-ben korán leáll, tehát az alapos fix (`.max()` a 18 tömbre plus JSON-méretkorlát) hatásos. **Ez follow-up, nem része ennek a változásnak.**
- **A teljes `npm audit` (dev is):** 16 találat (3 critical, 13 moderate), mind dev-függőség, ez nem része a feladatnak.
  - critical: `vitest` 3.2.4 és `@vitest/ui`, a `tinypool`-on át; a javítás a vitest 4.x-ben van, ez major. A Vitest UI szerver futása közben érinti a fejlesztői gépet.
  - moderate: `drizzle-kit` (az esbuild-kit/esbuild láncon), `typescript-eslint` (minimatch), `postcss-selector-parser`.
  - Élesbe egyik sem kerül, a `--omit=dev` szerint.

### S4 Deploy-terv (nem futtattam; minden lépés Robi külön go-jára)
1. ✅ **Bump** (Robi: „Yes, bump”, 2026-11-23): 6.132.0 → 6.132.1 (patch), `npm version --no-git-tag-version`. A `package.json` és a lock két gyökér-verziója változott, a CHANGELOG-ban a bejegyzés a `[6.132.1] — 2026-11-23` alatt van. Saját commit ezen az ágon.
2. **Rebase a `main`-re**, utána Robi merge-el. Egy másik session a todo-t archiválja a `main`-en.
3. **Planning review** (Robi: „Yes, request review”, 2026-11-23; a CA webhook 200, a Codex fut):
   - request: `~/agent-bus/requests/20261123-1145-mm6-6.132.1-deps-patch-deploy.md` (cél, diff, a fenti mérések, rollback, 3 nyitott kérdés: `npm ci` az élő app alatt, a hono frissessége, Node 20 EOL);
   - CA webhook és `codex exec -s read-only`;
   - „Stop” esetén nincs deploy.
4. **Push** az `origin main`-re.
5. **Pre-flight a boxon:**
   - szabad lemez és memória;
   - mindkét tenant HEAD-je, ez a rollback-pont;
   - a deploy-script egyezik-e a repóéval.
6. **`mm6-deploy telekom`.**
   - A lockfile változott, ezért a script a build előtt `npm ci`-t futtat. Utoljára 2026-09-12-én mértük: 702 csomag, 30 s.
   - Közben a memóriát mintavételezem. Ha az elérhető memória ~120 MB alá esik, leállítom a `next build`-et.
   - ⚠️ Az `npm ci` az élő app alatt cseréli a `node_modules`-t. Ha ezután a build bukik, a régi `.next` az új `node_modules`-szal szolgál ki, amíg egy deploy sikerül vagy a lock visszaáll (a script megjegyzése is ezt írja, 54–56. sor). Patch-szintű tranzitív emelésnél ezt elfogadhatónak tartom.
7. **Ellenőrzés utána (telekom):**
   - HEAD a pusholt commit, a `package.json` 6.132.1;
   - a boxon `npm ls zod hono @hono/node-server body-parser` az új verziókat mutatja, és `npm audit --omit=dev` 0;
   - pm2 online, a restart-szám csak eggyel nő;
   - `/login` 200, `POST /mcp` token nélkül 401;
   - az error logba nem jön új sor;
   - nem maradt `.next-old` vagy `.next-build`;
   - `/_next/image` 404.
8. **`mm6-deploy erste`**: ugyanez, plusz egy share oldal 200 (ez a view count-ot 1-gyel növeli).
9. **Rollback:**
   - Ha a build bukik, semmi nem cserélődik, de a `node_modules` már az új (lásd 6.).
   - Ha az app nem jön fel: a `.next-old` visszacserélése, `pm2 restart`, `mm6-maint off <tenant>`.
   - Sikeres deploy után: `git revert`, push, `mm6-deploy`. A régi lock miatt ez újra `npm ci`-t futtat.
   - Migráció nincs.

### Follow-upok (nem ebben a változásban)
- **Alapos fix (Robi dönt):** `.max()` a 18 tömbre és korlátos JSON-olvasó, vagy alacsony nginx-limit a feltöltések kivételével.
  - A fenti mérés szerint a zod 4.6.7 a `.max()`-os tömbön korán leáll.
  - Korlát nélkül 10 MiB-nál még OOM.
  - A REST `bulk-*` route-okat ma csak az nginx 200M-ja korlátozza.
- **Dev-audit:** a vitest 3 → 4 (major), plusz a drizzle-kit és a typescript-eslint lánca. Külön feladat, a `dependencies.md` szerint ütemezve.

### Planning review — Chief Architect: OK with changes (`~/agent-bus/answers/20261123-1145-mm6-6.132.1-deps-patch-deploy.md`)
- **Beépítve:**
  - **(8)** A CHANGELOG nem állítja, hogy a patch zárja az OOM-utat. A bejegyzés kimondja, hogy a hibás elemű nagy tömb validálása továbbra is memóriát visz (a régi 34–60 %-át, mérve), és ezt a külön body-size limit zárja.
  - **(5)** A todo-változás commitolva; a merge pontosan a saját commitjaimat viszi.
  - **(2, opcionális)** `npm view … dist.attestations`: a hono 4.13.20 és a @hono/node-server 2.1.11 SLSA provenance-szal jött, a GitHub Actions trusted publisher a `honojs/hono` és a `honojs/node-server` repóból. Az `npm audit signatures` 728 csomag registry-aláírását igazolta, ebből 139-nek attestation-je is van. `overrides` nincs, a legújabb marad.
- **A deploy-tervbe (S4) kerül:**
  - **(1)** Az `npm ci` előbb törli a `node_modules`-t. A telepítés ablakában egy lusta `require` vagy dinamikus import (egy route chunk első hívása) `MODULE_NOT_FOUND`-ot dobhat. Ezért off-peak megy, és az `npm ci` alatt a pm2 error logot figyelem. Ha ilyen sor jön, az a következő szelet (telepítés mellékkönyvtárba + csere), nem most.
    - ⚠️ Eltérés: az AGENTS.md szerint napközben is mehet. Ez a lockfile nélküli deployokra igaz; az időpontot Robi dönti el.
  - **(2)** A build után a boxon `grep -rl 'hono' .next/server`: a hono nincs a bundle-ben. Ezzel zárul a nyitott rés.
  - **(4)** Egy ellenőrzés, ami tényleg zod-ot futtat a boxon (a 401-es próba nem éri el):
    - bejelentkezett `tools/list` = 52 tool;
    - egy tool-hívás hibás payloaddal validációs hibát ad. A Codex a másik terv kapcsán megfigyelte, hogy ez HTTP 200, `result.isError: true` alakban jön.
    - Token kell hozzá. Robi futtatja, vagy a meglévő mm6 MCP connectorral, ha az ezen a tenanton van. Tokent nem kezelek.
  - **(6)** A pre-flight mindkét tenant HEAD-jét **és** a régi `package-lock.json` sha256-ját rögzíti. Az `npm ci` miatt ez a valódi rollback-pont.
  - **(3)** A Node 20.20.2 → 24.x (TIP-061, EOL) és a Next 16.4.6 nem ide tartozik. A Node-csere a következő, külön szelet.
  - **(7)** A memória-őr 120 MB-nál rendben van.

### Planning review — Codex: OK with changes (`~/agent-bus/answers/20261123-1145-mm6-6.132.1-deps-patch-deploy.codex.md`)
- **Ütközés a CA-val, Robi dönt:**
  - Codex: maintenance oldal fel és a tenant leállítása az `npm ci` előtt.
  - CA: az `npm ci` mehet az élő app alatt, off-peak, a pm2 error logot figyelve.
  - **Ajánlás: a CA-é.** Precedens: a 6.128.4 (2026-11-11, Next 16.4.5) pontosan így ment mindkét tenanton, `mm6-deploy`-jal, csendes időszakban. Az error log üres maradt, az `npm ci` alatt is (archív, ~9059. és 9076. sor).
  - A Codex változata a scripten kívüli kézi lépéseket kívánna (a script maga futtatja az `npm ci`-t, a lock-jelölőt is ő írja).
  - A mechanizmus-javítás (telepítés mellékkönyvtárba + csere, vagy a gate az `npm ci` elé) külön szelet, ahogy a CA javasolja.
- **Beépítve a deploy-tervbe:**
  - **Teljes rollback** (a 6.128.4-es lockfile-mozgató terv szerint, archív ~9079. sor). Ha az app nem jön fel:
    1. a boxon `git reset --hard <régi HEAD>`;
    2. `npm ci` (a régi lockkal);
    3. a `.next-old` vissza;
    4. `pm2 restart`;
    5. `mm6-maint off`, csak ha a `/login` 200.
    - Ha a régi lockkal az `npm ci` is bukik, a maintenance oldal fent marad, és Robi dönt.
  - **Clean-tree gate:**
    - helyben a working tree tiszta a commit után;
    - a boxon mindkét checkoutban `git status --porcelain` üres a pre-flightban.
  - **SHA és megállás:**
    - a deployolt SHA a review-zott commitok fast-forward merge-e a `main`-re (merge commit nélkül, hogy a box ugyanazt építse);
    - ha a Telekom bármelyik ellenőrzése bukik, az Erste nem megy.
  - **Bejelentkezett ellenőrzés** (egyezik a CA 4. pontjával): `tools/list` a baseline-hoz mérve, és egy share oldal 200 **mindkét** tenanton.
    - Javaslat, tokenkezelés nélkül: ennek a sessionnek a csatolt mm6 MCP connectora full scope-pal 52 toolt lát, ugyanannyit, mint a baseline. Ezen át csak olvasó hívások mennek:
      - előbb `matrix_status`, hogy kiderüljön, melyik tenanté;
      - a tool-szám a deploy előtt és után;
      - `get_mc_preview_files` hibás `sizes` payloaddal → `isError` validációs hiba.
    - A másik tenantot Robi ellenőrzi a saját tokenjével, vagy ott ez kimarad.
  - **Pontosság:** a CHANGELOG már kimondja, hogy a nagy, hibás tömb OOM-útja nyitva marad; a body-limit follow-up él, külön sessionben.
  - **Node:** a Node 20 EOL miatt a 24.x a következő, külön szelet, a meglévő runtime mellé telepítve.
- **Megjegyzés:** a 6.128.4-nél a lock gyökér-verzióját szándékosan nem emelték, hogy egy puszta bump ne indítson `npm ci`-t. Itt a lock úgyis változik (`npm update`), és az `npm version` is emelte. A következő bumpnál a `package-lock.json` verziómezőjét érdemes békén hagyni (`npm version` helyett kézzel a `package.json`-ban).

### 6.132.1 deploy — Robi: „CA but right now, off peak does not make sense presently”
- Robi döntött: a CA változata (`npm ci` az élő app alatt, a script alapértelmezése), és most, nem off-peak.
- [x] Push: `5c939e4..1b3e7ec`, fast-forward a `main`-re. A box ezt a 4 review-zott commitot építi.
- [x] **Pre-flight a boxon** (10:53 UTC):
  - lemez 46%, 1973 MB elérhető memória, 1553 MB szabad swap, Node 20.20.2;
  - a telepített `mm6-deploy` egyezik a repóval (`c3438a49…`);
  - mindkét tenant HEAD-je `9be22f7` (6.132.0), a lock sha256 `94a433f64dfd…`, ez egyezik a jelölővel; ez a rollback-pont;
  - a checkoutokban csak régi, követetlen fájlok vannak (`.env` mentések, `ecosystem.config.cjs`), követett fájl nem változott;
  - az erste error logban 3 régebbi sor 08:04-ről: Server Action-próba („Server Reference ID … Received "x"”). Az mm6-ban nincs Server Action, ez nem ehhez a deployhoz tartozik.
- [x] **DEPLOYOLVA `mm6-telekom`** (10:54 UTC):
  - 105 s, az `npm ci` 45 s (733 csomag);
  - a legkevesebb elérhető memória 897 MB, a swap legfeljebb 1016 MB;
  - az error logba 0 új sor jött, az `npm ci` alatt sem.
  - **Ellenőrzés:**
    - HEAD `1b3e7ec`, 6.132.1, a lock-jelölő egyezik;
    - a boxon `npm ls`: zod 4.6.7, body-parser 2.4.0, qs 6.17.1, fast-uri 3.1.9, ip-address 10.7.6, hono 4.13.20, @hono/node-server 2.1.11;
    - a boxon `npm audit --omit=dev`: 0;
    - `.next/server`: szó szerinti `hono` 0 fájlban; a 12 találat mind „honor/honour” kommentben és egy user-agent regexben, tehát a hono nincs a bundle-ben;
    - nincs `.next-old` és `.next-build`;
    - pm2 online, a restart-szám 2 → 3;
    - `/login` 200, `/_next/image` 404, `POST /mcp` token nélkül 401;
    - a share `3_Ml4cJyfDkA` 200; ez a view count-ot 26 → 27-re emelte.
  - **Bejelentkezett MCP-próba a Telekomon: nem futott,** nincs hozzá token ebben a sessionben. A connector az „ERSTE MessagingMatrix”, 52 toollal.
- [x] **DEPLOYOLVA `mm6-erste`** (10:58 UTC, Robi: „Yes, deploy erste”):
  - előtte 2436 MB elérhető memória, HEAD `9be22f7`, a követett fájlok tiszták;
  - 94 s, az `npm ci` 33 s (733 csomag);
  - a legkevesebb elérhető memória 1351 MB, a swap legfeljebb 1069 MB;
  - a deploy alatt 0 új sor jött az error logba;
  - ugyanaz a 23 Turbopack trace-warning, mint a Telekomnál (ismert tech-adósság).
  - **Ellenőrzés:**
    - HEAD `1b3e7ec`, 6.132.1, a lock-jelölő egyezik;
    - `npm ls`: ugyanazok az új verziók, mint a Telekomon; a boxon `npm audit --omit=dev`: 0;
    - szó szerinti `hono` 0 fájlban;
    - nincs `.next-old` és `.next-build`;
    - pm2 online, a restart-szám 2 → 3;
    - `/login` 200, `/_next/image` 404, `POST /mcp` token nélkül 401;
    - `/share/0FVkKhe4V3H3` 200; ez a view count-ot 1-gyel emelte.
  - **Error log a deploy után:** 3 → 12 sor. A 9 új sor 11:00:18-kor az ismert AWS SDK figyelmeztetés: az SDK 2027 januárja utáni kiadásai `node >=22`-t kérnek, a box `v20.20.2`-n fut. Az első S3-használatkor íródik ki, a korábbi deployoknál is megjelent. Hiba nincs, de ez is a Node-csere mellett szól.
  - **Bejelentkezett MCP-próba** (az „ERSTE MessagingMatrix” connectoron, a deploy előtt és után):
    - a `matrix_status` (2945 MC, 180 audience, 92 topic) és a `list_products` (7 termék) kimenete azonos;
    - a `tools/call` az új buildön zod-validálással fut;
    - a connector 52 toolt lát; ez a session elején lekért lista, a deploy után nem kértem le újra.
  - **Nem futott:**
    - a hibás payloados hívás. A kliensoldal ugyanazzal a sémával validál, így ilyen kérés el sem indul;
    - a bejelentkezett próba a Telekomon.

### Review (2026-11-23)
- **Jóslat és megfigyelés:**
  - az audit 0 lett, helyben és mindkét boxon is;
  - a lockfile pontosan a szimulált;
  - a `tsc`, az eslint, a vitest és a `tools/list` nem változott;
  - a hono nincs a bundle-ben.
- **Amit a jóslat kihagyott:**
  - 11-04 óta két új hono-advisory jött; a terv ezt a mai audit-futásból vette fel, H1 döntéssel;
  - a zod-patch nem zárja a nagy, hibás tömb OOM-útját, csak 34–60%-ra csökkenti. A body-limit follow-up kártyán indult, külön sessionben fut.
- **Az `npm ci` az élő app alatt** mindkét tenanton hibasor nélkül ment (45 s és 33 s). A CA 1. pontja szerinti `MODULE_NOT_FOUND`-ot nem láttam, így a mechanizmus-javításra (telepítés mellékkönyvtárba) most nincs bizonyíték.
- **Tanulság, javaslat** (Robi dönt, hova kerüljön):
  - az `npm version` a `package-lock.json` gyökér-verzióját is emeli;
  - a `mm6-deploy` a lock sha256-ja alapján dönt az `npm ci`-ről, ezért egy puszta bump is `npm ci`-t indít az élő app alatt. A 6.128.4 ezt kézzel kerülte el;
  - helye: egy sor az AGENTS.md „Versioning” részébe: „bump only `package.json`, by hand, not `npm version`”;
  - még jobb, ha ellenőrzés futja magától: a deploy-script csak a `packages` részt hash-elné, a gyökér-verziót nem.
- **Nyitott follow-upok:**
  - body-size limit (fut, `mm6-json-body-limits-and`);
  - Node 20 → 24 (TIP-061);
  - dev-audit: vitest 4 (major).

