## 2026-12-22 — `monitoring`-olvasók: tenant-szűrő a CTR-rangsorban, dátum szerinti periódus-sorrend az MCP-ben (KÉSZ, élesben a 6.144.2-vel, 2026-12-29)

A szeptember–novemberi riport-betöltés előkészítése közben (2026-12-21, `claude/monitoring-riport-9-11-2a0122`) talált két olvasóhiba. Szemantikus modell nem fedi le.
- [x] **Tenant-szűrő.** `mcPerformance()` (`src/lib/dashboard-creatives.ts`) a teljes `monitoring` táblán összegzett `(mc_number, mc_variant)` szerint, `client_id` nélkül, így a dashboard-strip CTR-rendezésében egy másik tenant riportja is rangsorolt. Most `clientId`-t kap és szűr rá. Teszt: `dashboard-creatives-ctr.test.ts` „ranks a tenant by its own reporting only” (piros → zöld).
- [x] **Periódus-sorrend.** A `list_report_periods` és a `report_performance` (`src/lib/mcp.ts`) `desc(period_from)` szerint rendezett, de a `period_from` `DD/MM/YYYY …` szöveg, így 2027 januárja után a 2026 decembere számított volna a legújabbnak. Most a `periodDateKey` szerint rendez, ahogy a `/api/monitoring`. A `get_mc_reporting` (~1179. sor) nem rendez, csak egyezést keres, ott nem kellett változtatni. Teszt: `mcp-report-performance.test.ts` „report periods across a year end” (2 teszt, piros → zöld).
- Ellenőrzés: az öt monitoring-tesztfájl 50/50 zöld, `tsc` és `eslint` tiszta. Élő DB-hez nem nyúltam.
- [x] Verzióemelés: `6.143.1` → `6.143.2` (patch), Robi döntése 2026-12-29.
- [x] Élesben a 6.144.2-vel (`21366fe`): telekom 21:53, erste 21:55 UTC, 2026-12-29. A `6.143.2` szám nem ment ki. Részletek: `tasks/done/claude-monitoring-6.144.2.md`.
