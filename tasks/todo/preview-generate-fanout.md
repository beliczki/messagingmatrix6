## 2026-12-29 — Creative Library: a Generate previews a közönség-másolatokat is lője (commitolva, a 6.144.1 kiadásban)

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
- [ ] Kiadás **6.144.1** (patch: hibajavítás), mindkét tenantra, előbb telekom, aztán erste.
  - Robi döntése (2026-12-29): a teljes helyi `main` megy ki, vagyis a még nem deployolt 6.144.0 (kérés-törzs méretkorlát) is, és a 13 nem pusholt commit is, köztük a `tasks/` szétbontása. A repo ekkor PUBLIC; a `repo-private.md` terv a push-t a privátra állítás utánra tette, ezt Robi most felülírta.
  - Lockfile, migráció és `templates/` nem változott az `origin/main` óta, tehát nincs `npm ci` és nincs `db:migrate`.
- [ ] Élesben: a szűrő törlése után Generate, és a lista 63-ról kb. 53-ra csökken (a 10 ACTIVE MC kiesik).
