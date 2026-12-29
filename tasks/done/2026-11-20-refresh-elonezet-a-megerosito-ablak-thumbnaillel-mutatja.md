## 2026-11-20 — Refresh előnézet: a megerősítő ablak thumbnaillel mutatja, mi cserélődik — Robi: „jó lenne ha itt kiírná már hogy mit fog refreshelni thumbnail-el”

Most a Refresh ablak csak általános szöveget ír, nem mondja meg, melyik kreatív cserélődik melyikre.

**Mechanizmus (javasolt):** a cseretervet egyetlen függvény számolja (`planShareRefresh`). Ugyanezt használja a Refresh (POST) és az előnézet is: egy új `GET /api/share-galleries/[id]/refresh`, ami nem ír semmit. Így az ablak nem mutathat mást, mint amit a Refresh tényleg csinál. Az elvetett kis megoldás: a családkulcs-logika a kliensben is lefutna. Ez másolat lenne, ami előbb-utóbb eltérne a szervertől.
Ütközés a CA tanácsával: a 6.131.0 válaszában azt írta, „Do not add a preview/dry-run layer”. Itt nincs külön réteg, mert az előnézet ugyanazt a függvényt hívja. A döntés Robié.

- [x] `src/lib/share-snapshot.ts`: a jelölt-keresés és a „legújabb a családban” rész kikerül a `planShareRefresh(tx, clientId, creatives)` függvénybe. Visszaadja a `{ from, to }` párokat fájlnévvel és `fileId`-val. A `refreshShare` ugyanezt hívja, a viselkedése nem változik.
- [x] `refresh/route.ts`: új `GET`, `withSession` mögött, kliensre szűrve. Válasz: `{ replaced: [{ from:{id,fileName,fileId}, to:{…} }] }`. Archivált share-re 409, mint a POST-nál.
- [x] `SharesView.tsx` `refreshSelected`: a kijelölt share-ek előnézetét párhuzamosan lekéri, és csak utána nyitja meg a megerősítő ablakot. Az ablak törzse (ReactNode) share-enként mutatja a párokat: n1 thumbnail → n2 thumbnail, alattuk a fájlnév. Thumbnail: `/api/files/<fileId>/thumbnail?w=200`, ami képre, videó-posterre és HTML5 zip posterre is működik. Ha nincs csere: „No newer versions — content and styles are re-read.” Görgethető, max. magasságú lista.
- [x] Szemantikus osztályok: `share-refresh-preview`, `__share`, `__pair`, `__thumb` (+ `thumb-checker`), `__arrow`, `__name`. Bekerülnek a `tasks/component-inventory.md`-be.
- [x] Integrációs teszt: a GET ugyanazt a párlistát adja, mint utána a POST `replaced`-je. A GET nem módosít semmit (metadata, kommentek, `updated_at` változatlan). Másik kliens share-jére 404.
- [x] Bump: 6.131.0 → 6.132.0 (minor, új HTTP route + látható változás), CHANGELOG. Deploy csak Robi go-ja után.

Ismert korlát: ha az előnézet és a Refresh gomb megnyomása között új verzió érkezik, a Refresh már azt hozza. A POST válasza a ténylegesen lefutott cserelistát adja vissza.

### Megvalósítás (nem commitolt) — Robi: „Mehet”
- `share-snapshot.ts`: a `planVersionSwaps(q, clientId, current)` kiemelve, és a `refreshShare` is ezt hívja. Új `previewShareRefresh`, ami csak olvas. A fájltípust a tárolt mime alapján adja meg a `creativeMediaKind`.
- `refresh/route.ts`: `GET` → `{ replaced: [{ from, to }] }`, az elutasítások ugyanazok, mint a POST-nál (404/409).
- `SharesView.tsx`: a Refresh előbb lekéri a kijelölt share-ek előnézetét, közben a gomb tiltva van. Az ablak törzse a `RefreshPreview`: share-enként régi → új thumbnail, alatta a fájlnév. Több share kijelölésekor a share címe is látszik. Ha nincs csere: „No newer versions — nothing is swapped.”
- Teszt: 2 új eset (12/12 zöld). Az előnézet ugyanazt a párlistát adja, mint utána a Refresh, és semmit nem ír. 404/409.
- Élő, csak olvasó próba a BlackFriday TCÜ share-en (helyi kód, éles DB): 18295 → 18303 (jpg, image) és 18302 → 18304 (mp4, video). A share érintetlen, `updated_at` 11:12:34.
- Nem ellenőrzött: az ablak megjelenése a böngészőben, mert a helyi app bejelentkezést kér.

### 2026-11-21 — Robi döntése, bump
- Robi döntött a CA-ütközésről: „direkt kérem hogy a dialogus mutassa mi mire cserélne”. Az előnézet marad.
- 6.132.0, CHANGELOG, commit `9be22f7`, push `ed2f6c6..9be22f7` (Robi: „Mehet a deploy”).
- Chief Architect: OK (`~/agent-bus/answers/20261121-1615-mm6-6.132.0-refresh-preview-deploy.md`). A pontjai:
  - A thumbnail route a kliensre szűr (`getFile(claims.cid, …)`), nem a share fájlkapujára, így a régi kép is betölt.
  - A `warmShareStills` miatti aggodalom már a 6.131.0-nál le volt zárva: csak a DB-lookupot várja meg.
  - Bejelentkezett GET-smoke-ot (200 + `replaced`, másik tenantról 404) nem tudtam futtatni, mert nem jelentkezem be. Helyette: a bejelentkezés nélküli GET mindkét tenanton 401, az élő DB-n a `previewShareRefresh` pedig a két várt cserét adja. A 404/409 eseteket a teszt fedi.
- [x] **DEPLOYOLVA `mm6-telekom`** (15:16 UTC): 44 s, a legkevesebb szabad memória 1279 MB, a swap legfeljebb 567 MB. Előtte: a box scriptje egyezik a repóval (`c3438a49`), előző HEAD `ed2f6c6`. Utána: HEAD `9be22f7`, 6.132.0, `/login` 200, a refresh GET bejelentkezés nélkül 401, pm2 online, az error logba nem jött új sor.
- [x] **DEPLOYOLVA `mm6-erste`** (15:17 UTC): 44 s, a legkevesebb szabad memória 1286 MB, a swap legfeljebb 604 MB. HEAD `9be22f7`, 6.132.0, `/login` 200, `/share/0FVkKhe4V3H3` 200 (ez a `curl` a viewCount-ot 1-gyel növelte), a refresh GET 401, az error logba nem jött új sor.
- [x] Deploy után: Robi megnyomja a Refresh-t a BlackFriday TCÜ share-en, és az ablakban a 18295 → 18303 és 18302 → 18304 párnak kell látszania. Utána DB-ben ellenőrizni: a kreatívok sorrendje, az n1 fájlok kikerültek a `files`-ból, a kommentszám változatlan, az audit sorban ott a `replaced`.
  - Robi megnyomta (2026-11-21 15:19 UTC). DB: a sorrend `18296,18297,18292,18303,18294,18293,18298,18299,18300,18304,18301`, az n1 fájlok (`o_YrF6…`, `3C8XaR…`) kikerültek a `files`-ból, az n2 fájlok bekerültek, a kommentszám 0 (előtte is 0), az audit sor `replaced: [{18295→18303},{18302→18304}]`.
