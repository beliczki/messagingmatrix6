# Monitoring: lejárt munkamenetnél az oldal elszáll

**Találta:** Codex, a 6.144.2 diffjének átnézésekor (2026-12-29). Régebbi hiba, a 6.144.2 nem javítja.

- A `/api/monitoring` lejárt munkamenetnél 401-et ad, JSON törzzsel. A `MonitoringTable.tsx` nem nézi az `r.ok`-ot, a hibát adatként veszi át, és a `data.rows.map` hibát dob.
- Teendő: előbb piros teszt (401-es válasz → hibaüzenet vagy belépés, nem összeomlás), aztán javítás. Nézd meg, hogyan kezelik ezt a többi oldalak, és azt kövesd.
