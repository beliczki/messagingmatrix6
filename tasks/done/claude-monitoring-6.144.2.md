# 2026-12-29 — A Monitoring lista előbb töltődjön, mint az üzenetek (6.144.2)

**Robi:** „Kezdd most” (csak olvasó mérés élesben) → „Írd át” (a lista jöjjön előbb, az üzenetek utána).

**Mechanizmus:** a Monitoring oldal egyszerre kérte a `/api/monitoring`-ot és a több megabájtos `/api/messages`-t, ami csak az előnézeti képekhez kell. Együtt lassítják egymást a szerveren. A mérések a gépen: `~/agent-bus/requests/20261229-2145-mm6-6.144.2-naplo.md`.

**Változás:** `MonitoringTable.tsx`, a `messages` lekérdezés `enabled: data !== null`; a részletek ablaka addig „Loading…”-ot ír, nem „unmatched”-et. Teszt: `tests/components/monitoring-table-load-order.test.tsx` (javítás előtt piros). Ára: az előnézeti képek később jönnek.

**Ugyanebben a kiadásban:** a két olvasóhiba (`tasks/todo/claude-elated-williamson-bd289b.md`), és az MCP-ben az azonos napon kezdődő periódusok időpont szerinti sorrendje.

**Szemantikai modell:** nem fedi, fogalom vagy szabály nem változik.

## Kiadás
**Robi (2026-12-29):** „ha zöld, mehet a merge és a deploy”; tenantok: „Mindkettő”; a két olvasóhibával: „Igen, együtt”.
- [x] Friss átnézés a teljes diffre (Codex): a kód rendben; a nyilvános repóba nem való adatok kivéve a kimenő előzményből, két kisebb észrevétel javítva.
- [x] A 6.144.1 (hub) kint van mindkét tenanton (2026-12-29, telekom 21:02, erste 21:19 UTC); addig a `main` zárolva volt.
- [x] Teljes tesztkör: 157 fájl, 1502 teszt zöld; `tsc`, `eslint` 0 hiba.
- [x] Deploy-terv átnézve (`~/agent-bus/requests/20261229-2145-mm6-6.144.2-deploy-v3.md`): Chief Architect OK változtatásokkal, Codex Stop; a nyitva maradt pontokról Robi dönt.
- Robi a Codex Stopja után (2026-12-29): „mehet így”, és a feladatot átadta az mm6 hubnak.
- [x] A hub vitte, Robi go-jával (2026-12-29, a hubnak: „Mehet a 6.144.2”). Kiadás: `21366fe` (a friss `main` behúzva, a kód azonos a tesztelt `f8b2cbb`-vel), tag `v6.144.2`, push 21:51 UTC. A kimenő előzmény ellenőrizve: a `667c216` nincs benne, és ügyféladat sincs benne.
  - **telekom: él 2026-12-29 21:53 UTC óta, erste: 21:55 UTC óta** (megfigyelve). A memóriaőr a build előtt indult, és egyik tenanton sem ölt. A legkisebb szabad memória 1217, illetve 1181 MB volt, a karbantartó oldal 1–1 s-ig állt.
  - Kapu mindkét tenanton: HEAD és 6.144.2; pm2-újraindulás +1; `/login` 200; session nélkül a `/api/monitoring` és a `/api/messages` 401, helyben és kívülről is; `/_next/image` 404; nemlétező share 404; az error.log nem nőtt; nem maradt build. Erstén a kézi `thm.json` byte-ra azonos maradt, az archivált share 200-at adott, és a megtekintésszáma nem változott. A telekom share-200 próbája nem futott (a v3 nyitott pontja, Robi go-jával).
  - MCP `list_report_periods` (erste): dátum szerint a legújabb van elöl. Mivel minden periódus 2026-os, a régi, szöveg szerinti sorrend ugyanezt adná. A januári esetet a tesztek bizonyítják; élesben az első 2027-es riportnál látszik.
  - A Mac-oldali figyelő a telekom végén nem állította le az őrt, mert az ssh szétvágta a parancsot. Kézzel leállítottam, az erste előtt javítottam; build közben nem futott.

## Később
- Újramérés élesben: a `/monitoring` oldal háromszor, a lista várakozása a régi 1,58–1,68 s-hoz képest. A deploynak nem része: Robi Chrome-jában csak az ő külön igenjével, különben ő nézi meg.
- Lejárt munkamenetnél az oldal elszáll: `tasks/backlog/monitoring-lejart-munkamenet.md`.
- Egy párosított sor, amelynek nincs előnézete vagy a kérése elhasal, a részletek ablakában „unmatched”-nek látszik (`MonitoringDetailDialog.tsx`; a `messageId` alapján kellene dönteni).
- A `report_performance` az azonos kezdetű, de eltérő végű periódusokat összevonja (`mcp.ts`).
- Ha a lista így is lassú: `(client_id, period_from)` index nagyobb `work_mem`-mel együtt (az index egyedül nem segít), vagy havi összesítő tábla, amit az import tölt.
