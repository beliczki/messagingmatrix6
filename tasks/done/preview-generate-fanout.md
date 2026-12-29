## 2026-12-29 — Creative Library: a Generate previews a közönség-másolatokat is lője (✅ KÉSZ, 6.144.1 él mindkét tenanton, 2026-12-29)

Kérés (Robi, 2026-12-29): „nem megy a generate preview, megnézed miért?” → „Igen, javítsd” (a gomb a nézetben lévő MC-k összes sorát küldje).

**Megfigyelve (2026-12-29, élő Erste, csak olvasva):**
- A gomb `(0)`: a keresőben `mc:426` volt elmentve. MC426a–c draft (nincs cellája), a `/api/messages` nem adja vissza, így nincs DCO csempéje.
- A számláló (`/api/previews/status`) minden nem archivált, sablonos sort számol, bármely státusszal, a draftokat is, és MC címkére csoportosít. A gomb MC-nként csak a csempe sorát küldte (az első ACTIVE sort).
- A 63 hiányzó MC: 10 ACTIVE, 40 csak INACTIVE (a régi sor), 13 nincs a mátrixban (MC408a–e, MC421a–MC425a, MC426a–c).
- A 10 ACTIVE-ból 9-nél a csempe sora már friss volt, a régiek a többi közönség-másolat (pl. MC330a: 17 sorból 15). A preview soronként tárolódik, és a megosztások a saját sorukét kérik le, tehát minden sornak kell.

**Javítás:** `src/lib/preview-run-scope.ts`. A könyvtár a nézetben lévő MC-k minden sablonos sorát küldi, a szerver kihagyja a frisseket. A panel továbbra is MC-ket számol. Teszt: `tests/unit/preview-run-scope.test.ts`.

**Nem ugyanaz a hiba:** az MCP `preview_generate` pmmid szerint keres, az egy sort jelöl. Ahhoz nem nyúltam.

**Nyitott (Robi döntése):** a számláló a draftokat (13) és a csak INACTIVE MC-ket (40) is számolja. Az INACTIVE-ok az Archived nézetben most már lőhetők, a draftokhoz viszont a könyvtárból nincs út. Két lehetőség: a számláló csak a lőhető sorokat számolja, vagy a draftokhoz legyen út.

- [x] Teszt elbukik a javítás előtt, utána zöld; unit + components 632/632; tsc tiszta.
- [x] Commit: `5019b0f` a `preview-generate-fanout` ágon (Robi, 2026-12-29: „igen, commitold és mehet a deploy”).
- [x] Kiadás **6.144.1** (`f2c5ad2`, tag `v6.144.1`), push 2026-12-29 21:00 UTC (Robi: „Mehet a push”). Tervreview: v1–v4 a `~/agent-bus/`-on; a v4-re CA OK, Codex Stop. Robi döntése a Stop ellenére: „Mehet (Recommended)”. A javított, konténerben tesztelt őrt (`d1441-run.sh`, sha256 `1cab87e6…a6d4`) reviewer nem látta; a szövege és a tesztek a privát rekordban vannak: `~/agent-bus/requests/20261229-2210-mm6-6.144.1-deploy-v5-record.md`.
  - **telekom: él 2026-12-29 21:02:56 UTC óta** (megfigyelve). Az őr nem ölt, a legkisebb szabad memória 882 MB, maint 1 s. HEAD `f2c5ad2`, 6.144.1; pm2 online, restart 0 → 1; nincs `.next-old`/`.next-build`; 0 tracked változás.
  - Kapu (127.0.0.1): `/login` 200, `/_next/image` 404, `/share/<nemlétező>` 404 (a share-200 kaput Robi elengedte: „Elengedem”). Login 2 MiB Content-Length-dzsel 413 JSON, chunked 413 JSON, `{}` 400 `missing_credentials`, nemlétező `@example.invalid` cím 401 `invalid_credentials`, `POST /api/drafts` 2 MiB chunked session nélkül 401.
  - Kívülről (nginx): `/login` 200, `POST /mcp` 2 MiB token nélkül 401, `POST /api/files/upload` 2 MiB session nélkül 401, login 2 MiB nginx HTML 413.
  - error.log 9 → 11: csak a két várt `[body-limit] 413 POST /api/auth/login` sor. A 9-ből az utolsó 6 a deploy előtt jött (20:58:37 UTC, `POST /test` 400, szkenner: „Server Reference ID did not match”).
  - A Mac-oldali poller az első futáson nem működött (a ControlMaster socket útvonala túl hosszú volt), így a telekom buildnél csak a boxon futó őr védett. Javítva; a kész telekom-naplón `FINAL rc=0`.
  - A telekom Creative Library első megnyitásakor (21:03:50 UTC) a login oldal jött: Robi nem volt bejelentkezve, jelszót pedig nem adok meg. A bejelentkezett GET-ágat lásd lent (21:17 UTC); a bejelentkezett, törzset olvasó POST-ágat az erstén a D6 igazolta (a Codex v4 2. pontja).
  - **erste: él 2026-12-29 21:19:40 UTC óta** (megfigyelve; Robi a telekom-figyelés 15. percében: „ok, folytasd az erstével”). Az őr nem ölt, a legkisebb szabad memória 887 MB, a Mac-oldali poller végig olvasta a heartbeatet. HEAD `f2c5ad2`; pm2 restart 0 → 1; egy tracked változás: a `templates/html/thm.json` kézi szerkesztése (HK_THM 2027-01-01, Robi: „Mehet, maradjon élő”), byte-ra azonos a deploy előtti másolattal.
  - Kapu: ugyanaz, mint a telekomon (413/413/400/401/401, kívülről 401/401/nginx 413), és `/share/cf_cU6mgoWil` (archivált) 200, a view_count 7 maradt; a telekom `/login` továbbra is 200. error.log 6 → 8, csak a két `[body-limit]` sor.
  - Telekom-figyelés a deployig (21:02:56–21:17 UTC): 60 kérés, 413 csak a saját próbám, 5xx nincs, error.log nem nőtt. 21:04:18-kor valaki bejelentkezett a telekomra (nem én); utána a Creative Library 15 bejelentkezett GET /api kérése 200 (`withSession` sikeres ága, GET). POST nem futott, mert a nézetben csak 3 feltöltött képkreatív van.
  - Az AGENTS.md „After” listájából a „szokásos mátrix-mentés mindkét tenanton” nem készült: éles adatírás lett volna, a tervben a D6 (erste Generate) váltotta ki. A telekomon bejelentkezett POST nem futott.
  - Robi döntése (2026-12-29): a teljes helyi `main` megy ki, vagyis a még nem deployolt 6.144.0 (kérés-törzs méretkorlát) is, és a 13 nem pusholt commit is, köztük a `tasks/` szétbontása. A repo ekkor PUBLIC; a `repo-private.md` terv a push-t a privátra állítás utánra tette, ezt Robi most felülírta.
  - Lockfile, migráció és `templates/` nem változott az `origin/main` óta, tehát nincs `npm ci` és nincs `db:migrate`.
- [x] Élesben (2026-12-29 21:20–21:32 UTC, Robi Chrome-jában; a végrehajtó Claude Code, Robi: „Igen, csináld te”, majd a Codex kifogására „Marad az igenem”): a `mc:426` keresés törlése után 3624/3624 kreatív, a panel „63 MCs missing, 84 in view”. Egy Generate: 102 lövés, 0 hibás; 39 `POST /api/previews/generate`, az nginx-naplóban mind 200; a szerver kb. 50 preview-sort írt percenként. A számláló **63 → 53 MC** (a várt kb. 53); a staleCount 2899 (21:22, már futás közben) → 2540, a freshCount 6060. A `mc:426` visszaállítva; a könyvtár többi szűrője és nézete változatlan (localStorage, előtte és utána kiolvasva). A box szabad memóriája a futás alatt legalább 1807 MB, az erste error.log nem nőtt, nincs újraindulás. Ez a bejelentkezett, törzset olvasó `withSession` út élesben. Az MCP `matrix_status` (ERSTE connector) is válaszolt.
  - A telekom 30 perces figyelése (21:02:56–21:33 UTC) tiszta: 108 kérés, 5xx nincs, 413 csak a saját próbám, error.log nem nőtt, nincs újraindulás.
