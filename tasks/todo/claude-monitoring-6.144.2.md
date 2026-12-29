# 2026-12-29 — A Monitoring lista előbb töltődjön, mint az üzenetek (6.144.2)

**Robi:** „Kezdd most” (csak olvasó mérés élesben) → „Írd át” (a lista jöjjön előbb, az üzenetek utána).

**Mechanizmus:** a Monitoring oldal egyszerre kérte a `/api/monitoring`-ot és a több megabájtos `/api/messages`-t, ami csak az előnézeti képekhez kell. Együtt lassítják egymást a szerveren. A mérések a gépen: `~/agent-bus/requests/20261229-2145-mm6-6.144.2-naplo.md`.

**Változás:** `MonitoringTable.tsx`, a `messages` lekérdezés `enabled: data !== null`; a részletek ablaka addig „Loading…”-ot ír, nem „unmatched”-et. Teszt: `tests/components/monitoring-table-load-order.test.tsx` (javítás előtt piros). Ára: az előnézeti képek később jönnek.

**Ugyanebben a kiadásban:** a két olvasóhiba (`tasks/todo/claude-elated-williamson-bd289b.md`), és az MCP-ben az azonos napon kezdődő periódusok időpont szerinti sorrendje.

**Szemantikai modell:** nem fedi, fogalom vagy szabály nem változik.

## Kiadás
**Robi (2026-12-29):** „ha zöld, mehet a merge és a deploy”; tenantok: „Mindkettő”; a két olvasóhibával: „Igen, együtt”.
- [x] Friss átnézés a teljes diffre (Codex): a kód rendben; a nyilvános repóba nem való adatok kivéve a kimenő előzményből, két kisebb észrevétel javítva.
- [ ] A 6.144.1 (hub) kint van mindkét tenanton; addig a `main` zárolva.
- [x] Teljes tesztkör: 157 fájl, 1502 teszt zöld; `tsc`, `eslint` 0 hiba.
- [x] Deploy-terv átnézve (`~/agent-bus/requests/20261229-2145-mm6-6.144.2-deploy-v3.md`): Chief Architect OK változtatásokkal, Codex Stop; a nyitva maradt pontokról Robi dönt.
- Robi a Codex Stopja után (2026-12-29): „mehet így”, és a feladatot átadta az mm6 hubnak.
- [ ] A hub viszi: merge, push, telekom, erste, újramérés.

## Később
- Lejárt munkamenetnél az oldal elszáll: `tasks/backlog/monitoring-lejart-munkamenet.md`.
- Egy párosított sor, amelynek nincs előnézete vagy a kérése elhasal, a részletek ablakában „unmatched”-nek látszik (`MonitoringDetailDialog.tsx`; a `messageId` alapján kellene dönteni).
- A `report_performance` az azonos kezdetű, de eltérő végű periódusokat összevonja (`mcp.ts`).
- Ha a lista így is lassú: `(client_id, period_from)` index nagyobb `work_mem`-mel együtt (az index egyedül nem segít), vagy havi összesítő tábla, amit az import tölt.
