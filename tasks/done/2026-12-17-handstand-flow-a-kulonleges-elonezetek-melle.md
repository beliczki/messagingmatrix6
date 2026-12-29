## 2026-12-17 — handstand-flow a különleges előnézetek mellé (KÉSZ; ÉLŐ 2026-12-17 10:08 UTC óta; Robi: „Mehet így”; Robi: „van már valami demo url-unk ahol külön építtett különlegesebb megjelenésket tudunk megmutatni, az mell étedd be ezt is handstand-flow néven …/Elonezet/MC422a_Flow_scroll_demo.html”)

**A demó-hely (megfigyelve 2026-12-17, read-only ssh és curl):**
- Box B nginx, `erste.messagingmatrix.ai` vhost: `location /artifacts/ { alias /var/www/erste-artifacts/; autoindex off; X-Robots-Tag noindex }`. A vhost megjegyzése: „Static, hand-made reports — erste only, not in the repo”. Egyik repóban sincs; a mm6 `deploy/nginx/` csak a maintenance- és proxy-snippeteket tartja.
- `/var/www/erste-artifacts/specialpreviews/` (root:root, 2026-11-02): egyetlen elem, a `progressbar-test-MC412a.html` és a `progressbar-test-MC412a/` mappa. Egy szinttel feljebb a `meret-eloszlas.html`.
- Láthatóság: nyilvános, a linket ismerő bárki látja. Bejelentkezés nélkül 200, a könyvtárlista 403, minden válasz `noindex`.
- Nem ez: a `demo.messagingmatrix.ai` nem létezik (NXDOMAIN); a `messagingmatrix.ai` a Plesk hoston (<cÃ­m: infra-map>) futó marketingoldal (`~/messagingmatrix-home`).
- **Lelet:** a `/artifacts/` helyet sem az infra-map, sem a Drive `MessagingMatrix/` dokumentumai, sem a memória nem említi.

**A fájl** (`MC422a_Flow_scroll_demo.html`, 6 808 981 B, sha256 `7bc4c40b…bcbd708b`):
- Önálló: 90 beágyazott JPG (3 kreatív × 30 kocka: MC422a Számla, MC423a George FIT, MC424a Wekerle LTP). CSP: `default-src 'none'; img-src data:; connect-src 'none'`.
- Nincs benne külső URL, helyi útvonal vagy titok. Az `Elonezet/` mappa mp4- és png-fájlja nem kell hozzá.
- Kifelé látszik: az ajánlat („akár 200 000 Ft is várhat”), a WPP által mutatott Telex-példa és a médiaterv említése, valamint ez a mondat: „Ez egy helyi előnézet, a hirdetés gombja inaktív.”

**Terv:**
- **Touches:** nem mm6-kód. Az érintett hely a Box B statikus könyvtára az erste vhost alatt. Szemantikus modell és dokumentum nem fedi le.
- **Ajtó:** egyirányú, kifelé publikálás: nyilvános link nem kiadott Erste-kreatívval és -ajánlattal. A fájl törölhető, de amit valaki addig letöltött, az nála marad. A hatókör kicsi: nincs nginx-változás, reload, deploy vagy bump, az erste app és a meglévő fájlok érintetlenek.
- **Cél (javaslat):** `/var/www/erste-artifacts/specialpreviews/handstand-flow/index.html` → `https://erste.messagingmatrix.ai/artifacts/specialpreviews/handstand-flow/`. Alternatíva a testvér mintájára: `specialpreviews/handstand-flow.html`.
- **Előrejelzés és ellenőrzés:**
  - curl: 200, `text/html`, `noindex`, és a letöltött bájtok sha256-a megegyezik a helyivel;
  - a `/specialpreviews/` továbbra is 403-at ad, a progressbar-előnézet 200-at;
  - böngészőben lefut a scroll-demó, a három kreatív váltható, konzolhiba és külső kérés nincs.
  - Ismeretlen: a 6,8 MB-os oldal betöltési ideje mobilon.
- [x] **S1** Robi go-ja („Mehet így”, 2026-12-17) után: `scp` a `/root/handstand-flow.upload.html`-be, a sha256 egyezett, `install -d … 0755`, majd `root:root 0644` és `mv` → `/var/www/erste-artifacts/specialpreviews/handstand-flow/index.html` (10:08 UTC). Nem volt nginx-változás, reload vagy deploy.
- [x] **S2** Ellenőrzés:
  - curl: a `/handstand-flow/` 200, `text/html`, `noindex`, 6 808 981 B; a letöltött fájl sha256-a megegyezik a helyivel. A perjel nélküli cím 301-gyel a perjelesre visz, gzippel 5,19 MB megy át.
  - A `/specialpreviews/` továbbra is 403, a progressbar `.html` és mappája 200.
  - Chrome-ban: a görgetés lépteti a kockát (01 → 23), az MC423a-ra váltva a 23. kocka marad és a kép kicserélődik. Újratöltés után a konzol üres; egyetlen HTTP-kérés van (maga az oldal), a többi 91 `data:` URI.
  - A jóslat bevált. A mobilos betöltési időt nem mértem.
  - Link: https://erste.messagingmatrix.ai/artifacts/specialpreviews/handstand-flow/
- [x] **S3** Robi: „Igen, írd be”. Az infra-map Box B részébe, az erste sor alá bekerült egy blokk: `/artifacts/` → `/var/www/erste-artifacts/`, nyilvános a linkkel, kézzel feltöltve, a `specialpreviews/` tartalma és a rollback helye.
- [x] **S4** Frissítés ZIP-letöltővel (Robi: „frissült a demo html mert zip letöltő is került oda”), 10:25 UTC.
  - Az új fájl sha256-a `25f593dc…ab282199`, mérete 6 864 924 B. Két gombbal bővült: „MC422a Flow ZIP” (a kiválasztott kreatív 30 JPG-je) és „Összes MC ZIP”. A ZIP-eket a böngésző rakja össze ugyanabból a 90 beágyazott JPG-ből, amely a régi fájlban is benne volt; ezt sorrendre és bájtra egyezőnek mértem. Új kép, külső hivatkozás vagy CSP-változás nincs, a látható szöveg csak a két gombbal bővült.
  - A régi változat a boxon a webrooton kívül maradt meg: `/root/handstand-flow-rollback/index.v1-7bc4c40b.html` (0700-s mappa). Visszaállítás: `cp -p` vissza az `index.html` helyére.
  - Ellenőrzés:
    - curl: 200, `noindex`, és a letöltött bájtok sha256-a egyezik; a `/specialpreviews/` 403, a progressbar 200.
    - Chrome-ban: a görgetés lépteti a kockát (01 → 23), a két ZIP-gomb látszik, és mindkettő `blob:` linket kapott a helyes fájlnévvel. Konzolhiba nincs.
    - A letöltést élesben nem kattintottam meg, és a blob tartalmát az oldal CSP-je (`connect-src 'none'`) miatt nem tudtam kiolvasni. A ZIP-tartalmat a készítő session ellenőrizte helyben (PhotoShop `tasks/todos/20261214-handstand-export.md`, 54. sor), és az élő fájl bájtra egyezik a helyivel.
