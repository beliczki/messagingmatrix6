## 2026-11-12 — Videó kezdőképe az utolsó előtti másodperc + mély link a nyitott előnézetre + WebM-tanulság (Robi: „Igen, mehet”, a library-ben is)

Robi kérése: a videók alapból az utolsó előtti másodpercet mutassák, mert akkor van rajtuk a teljes szöveg, ne a 0. képkockát. Kell továbbá mély link: ha egy előnézeti ablak nyitva van, a link oda vigyen.

**Kezdőkép.** Ma a szerver dönti el: a videó "thumbnail"-je a 0. still (`?thumb=` a share-proxyn, `/api/files/[id]/thumbnail` bejelentkezve). Ezt a library kártyái, a draft-borítók és a share csempéi mind ugyanígy kérik. A `VideoThumb` arra épít, hogy a poszter = 0. képkocka (nyugalmi idő 0:00, a 0-s indexre visszatérés a posztert fedi fel).
- Mechanizmus-szintű javítás: egy függvény a `still-strip.ts`-ben (`posterStillIndex(manifest)`): az a still, amelyik legközelebb esik a `hossz − 1 s`-hoz. Egy 10 s-os klipnél ez a 9.1 s-os tick. A szerver ezt adja posztereként, a `VideoThumb` pedig ettől az indextől indul. A badge nyugalomban `0:09 / 0:10`, a scrub a 0. képkockát is mutatja. A manifesthez nem kell új mező és nem kell újravágás: az index a meglévő mezőkből jön.
- A részletes nézet `<video>`-ja: a betöltés után az utolsó előtti másodpercre áll, saját felbontásban. Az első Play a 0-ról indul.

**Mély link.** A share nézete már most kétirányú URL-paraméterekben él (`share-view-params.ts`: theme, layout, size, q, commented, image). Ez egy új paramétert kap: `open=<elem kulcsa>`, például `?open=c-1234` vagy `?open=m-45-300x250`. A kulcs a stabil DB-id-ből jön.
- Nyitáskor, lapozáskor (előző/következő) és záráskor ugyanaz a `replaceState` írja.
- Betöltéskor, ha az elem létezik és a szűrők nem rejtik el, a dialógus nyitva indul.

Lépések:
- [x] 1. `posterStillIndex` (`still-strip.ts`) + unit teszt: 10 s → 9 s, 6 s → 5 s, 90 s → 88 s (döntetlennél a korábbi), ismeretlen hossz → 0.
- [x] 2. `readPosterResized` (`video-stills.ts`), a share `?thumb=` és a `/api/files/[id]/thumbnail` is ezt hívja. Az ETag a kiválasztott indexet tartalmazza, így a böngésző a régi 0-s posztert újraérvényesíti.
- [x] 3. `VideoThumb`: a manifest megérkezésekor az index, a shown és a ready a poszterindexre áll. Az overlay minden indexre mehet, kivéve a poszterét.
- [x] 4. `LateFrameVideo` (`ShareDetailDialog.tsx`, a fájllal kulcsolva): `loadedmetadata`-kor `hossz − 1`-re ugrik, az első Play a 0-ról indul, kivéve ha a néző már maga tekert. A library saját lejátszói (MatrixDetailDialog, ScaledMediaPreview, Assets, Drafts) változatlanok, ott csak a csempe kezdőképe váltott.
- [x] 5. `open` a `share-view-params.ts`-ben, tesztekkel. A `detailKey` a linkből indul, és ugyanaz a `replaceState` írja vissza. A nem létező kulcsot a meglévő effekt zárja be, és az URL-ből is kikerül.
- [x] 6. Ellenőrzés helyben, a WyEy2p share-en:
  - A csempék a teljes szövegű képkockát mutatják `0:09 / 0:10`-en, a scrub eléri a 0:00-t.
  - A dialógus videója 9.04/10.04-en áll, Play után 1.2 s-mal 1.18 s-on tart.
  - A `?layout=grid&open=c-18201` link nyitott dialógussal indul, a Next `open=c-18206`-ra vált (a videó újra 9.04-en), Escape után `?layout=grid` marad.
  - `open=c-999999`: zárva marad, az URL kitisztul.
  - A library-csempét nem néztem böngészőben, mert a helyi dev szerveren nem vagyok belépve. Ugyanazt a szerverfüggvényt hívja.
  - CHANGELOG az `[Unreleased]` alatt, verziójavaslat 6.130.0.
- [x] 7. WebM:
  - A korlát fölötti és a lejárt kódolás jelölőfájlt kap (`<fileId>-v2.webm.over`), ami újraindítás után is megmarad, és azonnal 422-t ad. Integrációs teszt 1 ms-os időkorláttal.
  - Mérés a boxon (Telekom-klip, nice 19, SSIM a forráshoz):
    - good/4: 99 s, 2.9 MB, 0.9811
    - good/5: 92 s, 0.9801
    - realtime/6: 19 s, 3.7 MB, 0.9817
    - realtime/8: 14 s, 4.1 MB, 0.9815
  - Átállás realtime/6-ra, `CACHE_VERSION` 2: a régi cache és a régi jelölők is újrapróbálódnak.

### 6.130.0 deploy — Chief Architect: OK with changes (`~/agent-bus/answers/20261112-1529-mm6-6.130.0-poster-deeplink-deploy.md`)
- [x] Push `fc5065d..654bec0` (Robi: „Igen, push + deploy”).
- [x] A CA-pontokból beépítve, saját commitban a 6.130.0-n belül, mert még nem ment élesbe:
  - A jelölő kétféle. A `.over` (korlát fölött) végleges. A `.timeout` 24 óra után lejár, mert a terhelés is okozhatja.
  - Jelölés csak akkor jön, ha a saját időkorlátunk ölte meg a kódolást (`killed && signal === "SIGKILL"`). Más leállást (OOM, ffmpeg-összeomlás) naplózunk, de nem jegyzünk meg.
  - A `?open=` csak `^[mca]-[0-9a-z-]{1,62}$` alakot fogad el.
  - Tesztek: lejárt `.timeout` után újra kódol (200), és rossz alakú `open` → null.
- Már teljesült a beépítés előtt is:
  - (3) a részleges kimenet a tmp-ben készül, utána copy + rename, így sosem kerül a cache-be;
  - (6) a poszter indexére a `readStillResized` határellenőrzése → 404, a Cache-Control nem változott.
- Nem csináltam meg:
  - (4) a régi `*-v1.webm` törlését (2 fájl, kb. 3.4 MB a köteten): törlés, Robi kifejezett jóváhagyása kell.
  - A CA szerint a Box B 91%-on van; ez nem stimmel: `/` 68%, a tárolókötet 10%.
- [x] Commit `ed0d719` (CA-javítások), push `654bec0..ed0d719`.
- [x] **DEPLOYOLVA `mm6-telekom`** (14:34 UTC):
  - 47 s, a legkevesebb szabad memória 1560 MB. HEAD `ed0d719`, 6.130.0, `/login` 200, `/_next/image` 404.
  - Poszter: ETag `s5-…-9-400` (a 10 s-os klip 9. stillje), If-None-Match-re 304.
  - WebM v2: hidegen **16.9 s** (reggel 110 s), 3.7 MB; másodszor 0.05 s. A legkevesebb szabad memória 1978 MB.
- [x] **DEPLOYOLVA `mm6-erste`** (14:36 UTC):
  - 42 s, a legkevesebb szabad memória 1534 MB. HEAD `ed0d719`, 6.130.0, `/login` 200, `/_next/image` 404.
  - Poszter: index 9, 304.
  - WebM v2: hidegen **6.5 s** (reggel 29.8 s), 627 KB; másodszor 0.02 s.
  - Az error logban a deploy óta nincs új sor.
  - Korábbi, nem ehhez tartozó sor: 14:11:45-kor egy `uncaughtException: Controller is already closed` még a 6.128.4-es kódon. Valószínűleg egy megszakított videó-Range-stream. Egyetlen előfordulás; ha ismétlődik, a `readFileStream` → web stream átalakítást kell megnézni.
  - A `?open=` élesben még nem volt kipróbálva, helyben igen.
- [x] A régi `*-v1.webm` törlése (Robi: „igen, töröld a két régi webm-et”). A két fájlt név szerint töröltem, összesen 3.4 MB; v1-es jelölő nem volt. A v2-es fájlok megvannak, az ERSTE WebM 0.05 s alatt jön a cache-ből. Ez a kérés a WyEy2p `downloadCount`-ját +1-gyel növelte.
