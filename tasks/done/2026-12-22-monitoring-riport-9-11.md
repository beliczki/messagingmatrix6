# 2026-12-22 — Kész: a 9., 10. és 11. havi AdForm-riport bent van az Erste Monitoringban

**Feladat (Robi, 2026-12-21, a hubban):** a szeptemberi, októberi és novemberi riport feldolgozása a Monitoringba; az augusztus csak akkor, ha hiányzik (nem hiányzott).

**Ajtó:** egyirányú (éles adat írása). Kód, migráció, deploy nem volt. Szemantikai modell nem fedi. Az ingest leírása: `REBUILD_SPEC.md` §4.9a (Drive, `mm6-docs/`, 2026-09-06).

**Ez a repo nyilvános.** Az ügyfél számai, a fájlok ujjlenyomata, a mentés helye és a teljes napló ezért a gépen van: `~/agent-bus/requests/20261221-1330-mm6-monitoring-riport-9-11-naplo.md`, a review-anyag mellett.

- **Út:** ugyanaz a feltöltő, de az app a Macen futott (`dev:erste`), mert az import csúcsmemóriája az éles app újraindítási korlátja fölé ment volna. Nem script.
- **Eredmény:** Robi go-jára („Igen, betöltheted”) mindhárom hónap bent van; a sorok, a napok és az összegek egyeznek az ellenőrző táblával, a korábbi hónapok változatlanok.
- **Visszaállás:** a három periódus törlése az erste tenantra. Ez éles törlés, csak Robi külön szavára; a dump tartalék.
- **Review:** Chief Architect és Codex, a végén OK változtatásokkal; az adatdiffet friss ellenőr a forrásfájlokból újraszámolta: OK.

## Észrevételek
- [x] `mcPerformance` tenant-szűrő nélkül, és az MCP periódus-sorrendje szövegként: javítva a 6.144.2-ben.
- A Monitoring lista élesben lassan tölt (a betöltés előtti értéket nem mértem): `tasks/todo/claude-monitoring-6.144.2.md`.
- `reapply-products` soronként frissít; ekkora táblán lassú lesz.
- Hiányoznak platform-aliasok (lista a naplóban).
- Elavult komment az `src/app/api/monitoring/route.ts` elején („no day dimension”).
- A `next dev` (16.4.5) induláskor egy „nextjs-agent-rules” blokkot ír az `AGENTS.md` végére; `agentRules: false` kapcsolja ki.
