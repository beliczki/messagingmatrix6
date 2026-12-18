## 2026-11-12 — Share: videós share-ben se Image preview, se képletöltés; WebM letöltés (Robi jóváhagyta: „igen, mehet a terv, fix minőség jó”)

Robi kérése: ha egy share-ben videók vannak, az Image preview kapcsoló és a képformátumos letöltés értelmetlen. A videó legyen letölthető WebM-ben is, a Download all menüben és a részletes nézet Download gombján is, formátumválasztó legördülővel.

**Gyökérok, Image preview:** a `canImagePreview` (`ShareGallery.tsx:264`) minden nem-képes creative-ot cserélhetőnek számol: a videót és a HTML5-csomagot is. A kép-mód viszont csak MC-n cserél (`item.kind === "matrix" && imageMode`), creative-ra az `imageSrcFor` nem ad képet. Tiszta videós share-ben ezért a kapcsoló 0-s számlálóval kirajzolódik, és nem csinál semmit. Javítás: a feltétel ugyanaz legyen, amit a kártyák használnak, vagyis legyen MC a share-ben. A mobil Actions menü ugyanazt a flaget kapja.

**Download all:**
- A képformátum-sorok csak akkor jelennek meg, ha van konvertálható kép (MC-preview vagy raszteres creative).
- A videósorok (as Original MP4, as WebM) csak akkor, ha van videó.
- Vegyes share-ben két csoport jelenik meg, címkével, ahogy most a Preview images · N. Mindegyik csak a saját fajtáját konvertálja, a többi eredetiben megy.

**WebM a szerveren:** a boxon ffmpeg 6.1.1 fut libvpx-vp9 és libopus kódolóval, 2 vCPU-n, 3.8 GB memóriával. Az nginx `location /` timeoutja 300 s, mindkét tenanton.
- `?as=webm` ugyanazon a `/share/[id]/file/[fileId]` route-on, amelyen a képkonverzió is megy.
- Kódolás: VP9 + Opus, fix minőséggel (CRF), knob nélkül.
- Cache a stillek mellé: `<client>/.thumbs/<fileId>.webm`. Másodszorra azonnal jön.
- Folyamatonként egyszerre egy kódolás fut, ugyanarra a fájlra legfeljebb egy (single-flight). Publikus, bejelentkezés nélküli úton ez tartja korlátban a CPU-t: egy videó legfeljebb egyszer kódolódik.
- A `downloadCount` nő, ahogy a képkonverziónál.
- Ha a forrás már WebM, a sor nem jelenik meg (mint a képformátumoknál).

Lépések:
- [x] 1. Mérés a boxon: MC412a 1920x1080, 10 s, 6.2 MB MP4, hang nélkül. VP9 CRF 32, `-cpu-used 4`: 29.7 s, 441 KB; `-cpu-used 6`: 31.2 s (nem gyorsabb). A mintát Range-kéréssel húztam le, így nem számított letöltésnek. Tanulság: az ffmpeg `-nostdin` nélkül a heredoc maradékát parancsként olvasta, ezért a takarítás elmaradt; a mappát utána kézzel töröltem. Az appban is `-nostdin` megy.
- [x] 2. `canImagePreview` = van MC a share-ben (`ShareGallery.tsx`). A mobil Actions menü ugyanezt a flaget kapja.
- [x] 3. `src/lib/video-formats.ts` (kliensbiztos: formátumlista, címke, `isConvertibleVideo`, `withVideoFormat`) és `src/lib/video-convert.ts`: ffmpeg `nice -n 10` alatt, a cache a stillek mellett (`<client>/.thumbs/<fileId>-v1.webm`), egy fájlra egy futás, folyamatonként egy kódolás. Eltérés a tervtől: nem a stillek 2-es ffmpeg-keretét használja, hanem saját, egyhelyes sort, mert egy kódolás már mindkét magot viszi. Bekötés: `?as=webm` a share file route-on; 400, ha a fájl nem videó vagy már WebM; 503, ha nem sikerül. Új integrációs tesztek a `share-file-convert.test.ts`-ben: valódi 1 s-os klip, VP9 64x48, a második kérés a cache-ből jön, a `downloadCount` 2; képre és WebM-re 400.
- [x] 4. `ItemDownloadMenu` → `VideoDownloadMenu`: as Original MP4, as WebM. A WebM-et fetch-csel tölti, a gomb közben „Converting…” (spinnerrel), hiba esetén „Conversion failed”. Közvetlen linkkel ~30 s-ig semmi nem látszana.
- [x] 5. `BulkDownloadRows` és `bulkEntry`: a képformátumok csak akkor jelennek meg, ha van kép (`pictureCount`), a WebM csak akkor, ha van videó (`videoCount`). Ha MC vagy kép is van mellette, a WebM saját „Videos · N” címke alatt áll. Az „as Original” mellé a videók kiterjesztése is kiíródik (MP4). Új mód: `{ mode: "video", as }`. A mobil Actions menü ugyanezeket kapja.
- [x] Mellékesen: a `DownloadMenu` resize-figyelője a scroll-kezelőt hívta, a `contains(window)` kivételt dobott, és a menü nyitva maradt. Mostantól saját `onResize` zárja be. Átméretezéssel ellenőrizve.
- [x] 6. Ellenőrzés helyi dev szerveren, az éles DB-vel:
  - Videós share (WyEy2p): nincs Image preview. A Download all, a részletes nézet és a mobil Actions menü is „as Original MP4” és „as WebM” sort mutat.
  - Egy WebM-letöltés végig: „Converting…”, utána 200. A helyi cache-ben VP9 1080x1920, 10.04 s, 492 KB. Mellékhatás az éles DB-ben: a WyEy2p `downloadCount` +1, a `viewCount` néhány oldalbetöltéssel nőtt.
  - MC-share (d1zZ7rcWrpMn): van Image preview (20), a menü változatlan, WebM nélkül.
  - Képes share (zYivZmN1jRkl): változatlan.
  - Vegyes share (videó és kép vagy MC együtt) nem volt az utolsó 40 ERSTE share-ben, azt nem láttam.
  - vitest: 119 fájl, 1107 teszt zöld. tsc tiszta.
- [x] 7. CHANGELOG az `[Unreleased]` alatt. Verziójavaslat: 6.128.4 → 6.129.0 (minor). Nincs commitolva.

### 6.129.0 deploy — Chief Architect: OK with changes (`~/agent-bus/answers/20261112-1459-mm6-6.129.0-webm-deploy.md`)
- [x] Push `5afc63b..358d711` (Robi: „Igen, push + deploy”). Pre-flight: 12 GB szabad a `/`-en, 2120 MB elérhető memória, mindkét tenant `5afc63b`, pm2 online, a deploy-script `c3438a49`.
- [x] Deploy felfüggesztve, Robi döntött: „Igen, építsd be”. Az 1. és 2. pont beépítve, a verzió marad 6.129.0, mert még nem ment élesbe.
  1. Felső korlát bemenetenként: execFile `timeout` 240 s, SIGKILL (az nginx 300 s alatt), `-threads 2`, és előellenőrzés: a forrás mérete legfeljebb 150 MB, ffprobe-hossz legfeljebb 60 s, felbontás legfeljebb 1080p. Felette 422, a gomb azt mondja: használd az Original-t.
  2. A várósor korlátja: folyamatonként legfeljebb 2 várakozó kódolás, felette 503 `Retry-After`-rel. A Download all sorban kér (`for` + `await`), ezt ellenőriztem.
  - Mellé: egy naplósor kódolásonként (fileId, ms, be/ki bájt), hogy látszódjon a visszaélés.
  - 3. (memória): a 150 MB-os korlát lefedi. 4. (Cache-Control): az eredeti bájtok ágával egyezik (`public, max-age=86400`), nem változtatok. 5. (`.thumbs` takarítása törléskor + méretriport): külön feladat, a stillekre is igaz.
  - Beépítve: a forrásméret előre a DB-ből jön, a hossz és a felbontás ffprobe-bal a kódolás előtt. A korlát feletti fájl memóriában marad, így nem töltjük le újra. 422 esetén a gomb „Too long for WebM”, 503 esetén „Busy — try again”. A sor: legfeljebb 2 várakozó, unit teszttel (`tests/unit/video-convert-queue.test.ts`). Integrációs teszt: 2560x1440 és 61 s → 422, kódolás és letöltésszámlálás nélkül. Naplósor: `[video-convert] <fileId> webm WxH Ns Nms in= out=`.
- [ ] Nyitott, külön feladat (CA 5. pont): a `.thumbs` alatti WebM-ek (és a stillek) törlése, amikor a fájl vagy a share törlődik, plusz méretriport.
- [x] Commit `fc5065d` (a korlátok), push `358d711..fc5065d`.
- [x] **DEPLOYOLVA `mm6-telekom`** (14:07 UTC): 52 s, `npm ci` nem futott, a legkevesebb szabad memória 1152 MB, a swap legfeljebb 694 MB. HEAD `fc5065d`, 6.129.0, next 16.4.5, `/login` 200, `/` 307, `/_next/image` 404, az error log üres. Előtte ellenőrizve: `nice`, `ffmpeg`, libvpx-vp9 és libopus megvan.
  - WebM-próba (`3_Ml4cJyfDkA`, 1080x1920, 10 s, 13.6 MB): hidegen **110 s**, 2.9 MB; a második kérés 0.13 s, a cache-ből. A legkevesebb szabad memória 1392 MB. A naplósor megjelent. A share `downloadCount`-ja +2.
- [x] **DEPLOYOLVA `mm6-erste`** (14:13 UTC): 51 s, a legkevesebb szabad memória 909 MB, a swap legfeljebb 755 MB. HEAD `fc5065d`, 6.129.0, `/login` 200, `/_next/image` 404. Az error logban csak az ismert AWS SDK Node 20 figyelmeztetés van.
  - WebM-próba (WyEy2p, MC412a 1920x1080, 10 s, 6.2 MB): hidegen 29.8 s, 441 KB; másodszor 0.05 s. A legkevesebb szabad memória 1755 MB. A WyEy2p `downloadCount`-ja +2.
- [ ] **Tanulság:** a kódolási idő erősen tartalomfüggő. A Telekom-klip 11 s/s, az ERSTE-klip 3 s/s. Ilyen tartalom mellett a 240 s-os időkorlát kb. 20 s-nyi videót enged, nem 60 s-ot. Ami túllépi, azt most minden kérés újra 240 s-ig kódolja, majd 503-at kap.
  - Javaslat: a lejárt kódolást ugyanúgy jegyezze meg, mint a korlát fölöttit (422, „Too long for WebM”).
  - Mérjünk gyorsabb beállítást (`-deadline realtime` vagy `-cpu-used 5`) ugyanazon a klipen.
