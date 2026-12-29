## 2026-11-23 — Régi MM kivezetése a B boxon (TERV, Robi go-jára vár)

Kérés: a Head of Dev 2026-11-23-i üzenete; a Head of Security szerint Robi döntése „Vezessük ki”. **Robi ebben a sessionben még nem erősítette meg.** A régi MM másik repó, abba nem írok. Box-tények: infra-map, „Box B”, a `proficio.messagingmatrix.ai → mm-server-proficio` és az `mm-server-erste` sor.

### ⚠ Lelet (2026-11-23, csak olvasva): élő kulcsszivárgás
- A `mm-server-proficio` buildjében (2026-02-08) **három nyilvánosan kiszolgált JS-fájl tartalmazza a `.env` `VITE_ANTHROPIC_API_KEY` értékét** (`assets/Settings-*.js`, `assets/ai-assistant-*.js`, `assets/templates-*.js`). Mindhárom HTTP 200-zal letölthető, és a letöltött válaszban benne van a kulcs. A `VITE_` előtagú változókat a Vite a böngésző-bundle-be égeti.
- Az elmúlt 14 napban ezt a három fájlt 13, 23 és 12 alkalommal töltötték le, 8–15 különböző user agenttel. **A kulcsot kompromittáltnak kell tekinteni.**
- Ugyanez az érték az mm6 két tenantjának és a customBrainnek a `.env`-jében nincs meg. A `VITE_SUPABASE_PW`, a `JWT_SECRET` és az `MCP_BEARER_TOKEN` egyik build-fájlban sincs benne. A `/.env` és a `/.git/config` útvonal az SPA `index.html`-jét adja (ugyanaz a sha, mint a `/`-é), tehát ott nincs szivárgás.
- **A kulcs törölve:** Robi 2026-11-23-án ezt írta: „ezt már letörröltük”. Ezt én nem ellenőriztem, a kulccsal semmit nem próbáltam ki. A kiszolgálás 11:25 UTC óta leállt (lent, 1. lépés).

### Használja-e még valaki (2026-11-23, csak olvasva)
- `mm-server-erste`: nincs vhost, a portját kívülről a ufw zárja, élő kapcsolata 0, és az MM6 repó nem hivatkozik rá. Csak a boxról érhető el.
- `mm-server-proficio`: nincs saját access logja. A kérései a közös `access.log`-ba mennek, a customBrainé és a default szerveré mellé, és ez a log **14 napig** él, nem 30-ig.
  - 14 nap alatt a felülete bundle-jét 151-szer töltötték le böngésző user agenttel (124-szer 2026-11-09-én, utána naponta 1–5-ször), 18 különböző kliensről.
  - Író API-hívás nem volt, csak scanner-POST-ok, amelyek 301-et kaptak.
  - Nem néztem meg, hogy a régi frontend a saját API-ját hívja-e, vagy közvetlenül a Google-t. Ezért az API-hívások hiánya nem bizonyítja, hogy senki nem használja. Hogy a 18 kliens valódi felhasználó-e (például Proficio), azt Robi dönti el.
- Adat: mindkét app mappájában SQLite-fájlok vannak (`db/*.db`), és mindkettőnek van `.env`-je titkokkal. Rollback-pontként a helyükön maradnak.

### Lépések
**Door:** az 1. lépés visszafordítható, de kifelé látszik (a proficio domain megszűnik); a 2. lépés egyirányú.
- [x] **0.** Robi 2026-11-23: „Igen, állítsd le” (ezzel a „Vezessük ki” megerősítve). A kulcsot Robi szerint már törölték („ezt már letörröltük”, 2026-11-23).
- [x] **1. Leállítás — KÉSZ 2026-11-23 11:25 UTC** (a B box-session reboot-ablaka után, vele egyeztetve):
  - Időbélyeges mentés a boxon: a proficio vhost valódi fájlja és a pm2 dump (`…-20261123-112459`); a `sites-enabled` bejegyzés symlink maradt.
  - **Sorrend a tervtől eltérően:** előbb a vhost, utána a pm2. Így a kulcsos fájlok azonnal elérhetetlenné váltak, és 502-es pillanat sem volt.
  - A vhost `location /`-ja `return 410;`, a szöveges „megszűnt” oldal helyett, mert szöveget nem adtál. `nginx -t` ok, reload.
  - `pm2 stop mm-server-proficio mm-server-erste`, `pm2 save` (11:25:30): a mentett dumpban mindkettő `stopped`, ezért a következő reboot sem hozza vissza őket. A két régi port nem figyel.
  - Kívülről ellenőrizve: a proficio domain `/` és a három kulcsos fájl 410-et ad, az erste és a telekom `/login`-ja 200, a brain 200, az nginx error logban nincs új sor.
  - Az eredeti terv lépései:
  - `pm2 stop mm-server-proficio mm-server-erste`, majd `pm2 save`;
  - a proficio vhost a valódi fájl időbélyeges mentése után egy statikus „megszűnt” oldalt ad (a szövegét Robi adja), vagy 410-et;
  - ellenőrzés: a proficio domain a megszűnt-oldalt adja, a három kulcsos fájl nem tölthető le, az mm6 két tenantjának `/login`-ja 200, a customBrain él;
  - visszaállítás: `pm2 start mm-server-proficio mm-server-erste`, `pm2 save`, a vhost-mentés vissza, `nginx -t && systemctl reload nginx`.
- [ ] **2. Törlés** (külön go, az 1. után néhány nappal): a két app mappája (benne a SQLite-fájlokkal és a `.env`-ekkel) tömörítve a Hetzner kötetre, csak rootnak olvashatóan; titkot tartalmaz, ezért nem kerül a Drive-ra titkosítás nélkül. Utána `pm2 delete` mindkettőre, `pm2 save`, a vhost és a symlink törlése, `certbot delete --cert-name proficio.messagingmatrix.ai`. Visszaállítás csak az archívumból lehetséges.
- [ ] **3.** Az infra-map Box B sorait a gazdája (Learning) frissíti, jelzem neki.
- Ha az 1. lépés a Node-csere előtt lefut, a régi MM-et nem kell Node 24 alatt tesztelni.
