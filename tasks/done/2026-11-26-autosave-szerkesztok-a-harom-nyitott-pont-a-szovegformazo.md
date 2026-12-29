## 2026-11-26 — Autosave-szerkesztők: a három nyitott pont + a szövegformázó sor kurzorugrása (KÉSZ, 6.138.0, ÉLŐ mindkét tenanton 2026-11-26 óta, a 6.139.0-val; Robi: „Igen, mehet B”, „Yes, bump 6.138.0”)

Robi: „csináljuk meg a nyitott pontokat”, közben pedig: „a texformatting is elugrál nekem gépelés közben a sor végére”. Ág: `claude/autosave-editors` (a main `26456ee`-ről).

**A hibák (kódból követve, még nem reprodukálva; mindegyiket egy piros teszt dönti el):**
1. **`TextFormattingRuleRow`** (`MessageEditor.tsx:1668`), Robi tünete. A sor minden `rule.version` változáskor felülírja a helyi szövegét a szerverről (`useEffect([rule.id, rule.version])`), és a verziót a saját mentése is emeli. A lánc: PATCH → `invalidateQueries(["text-formatting"])` → refetch → a sor visszaírja azt a szöveget, ami a PATCH-ben ment ki. A mentés futása alatt gépelt karakterek eltűnnek, és mivel a mező értéke kívülről változik, a kurzor a sor végére ugrik. Ugyanitt két további hiba: nincs mentés-sorosítás (a második PATCH a régi verzióval megy, és 409-et kap a saját mentésére), és minden hiba (`!r.ok`) csendes.
2. **`MediaEntityDialog`** (asset és creative), három hiba:
   - Nincs mentés-sorosítás.
   - A 409 választ rossz kulcson olvassa: `current`/`row`-t keres, a szerver `currentRow`-t küld (`src/lib/optimistic.ts:22`). Ezért a konfliktus „error”-ként jelenik meg. Utána minden mentés megint 409-et kap, mert a snapshot nem lép előre, és csak a dialógus bezárása segít.
   - Ha a felhasználó a ‹ › léptetővel már másik elemre lépett, a később érkező válasz a régi elemet teszi vissza snapshotnak. A következő autosave az új elem mezőit a régi elem sorára írja. Ez látens adatrontás; a MessageEditor `openRowIdRef`-fel már kivédi.
3. **`HeaderDetailDialog`** (audience és topic): nincs mentés-sorosítás. 409-nél `setCommitted(current)` fut, erre az autosave effekt újra lefut, és a draftot az új verzióra küldi. Így a másik felhasználó mezőit csendben visszaírja: ez épp az a lost update, amit a spec §8.2 tilt.
4. **`MessageEditor.handleWriteError`**: egy elhagyott kártya késve érkező hibája (nem 409) a most nyitott kártyán mutat „Save failed”-et.

**A mechanizmus egy mondatban:** mind a négy szerkesztő kézzel írja a saját autosave-ciklusát (helyi buffer, snapshot, futó mentés, a válasz átvétele, 409, hiba), és mindegyikből más szabály hiányzik.

**Dokumentum és kód eltérései** (REBUILD_SPEC a Drive-on, 2026-11-25):
- A §8.2 és a §6.3 szerint a 409 terminális, csak Reload van, és a szerkesztő „must never auto-rebase-and-retry”. A §8.2 viszont ezt csak a Message Editorra mondja ki.
- A §6.3a (HeaderDetailDialog) és a §6.4 (MediaEntityDialog) ezt írja: „409 → setCommitted(currentRow) + Refreshed badge; user's draft fields are preserved”. Ez épp az a rebase, amit a §8.2 lost update-nek nevez, vagyis a spec ellentmond önmagának.
- A kódban a HeaderDetailDialog a §6.3a-t csinálja. A MediaEntityDialog egyiket sem: a rossz kulcs miatt error lesz belőle.
- A §6.3 (788. sor) „formatting rules popover”-t ír, a kódban soron belüli sorok vannak. A szövegformázó sor mentési szabályairól a spec nem ír.
- Szemantikai modell, ami ezt lefedné, nincs.

**Két út:**
- **A) Kis javítások komponensenként:** mindegyik komponens megkapja a hiányzó szabályt. Kisebb a diff, de a négy kézi ciklus marad, és a következő szerkesztő megint elfelejt egy szabályt.
- **B) A mechanizmus javítása (ajánlott):** egy közös hook, a `useVersionedAutosave` (`src/app/(app)/_components/`), ami egy helyen tartja a szabályokat:
  - egyszerre egy mentés fut;
  - választ csak a még nyitott sorra vesz át;
  - a 409 terminális, és csak Reload van;
  - hiba után csak változásra küld újra (`autosaveDue`, már tesztelt);
  - a buffert csak sorváltás tölti újra, a saját visszhangja nem.

  Erre áll át egyenként a `TextFormattingRuleRow`, a `HeaderDetailDialog` és a `MediaEntityDialog`. A MessageEditor a saját ciklusán marad (kétlépéses mentés, Global, released version), és csak a 4. pont javítását kapja; az átállítása későbbi szelet lehet. Testvérhibák, amiket bezár: a fenti 1–3. mind, és mindegyikre a régi viselkedéssel pirosra menő teszt jön.

**Touches:**
- A fenti három komponens és a `MessageEditor.handleWriteError`.
- Szomszédok: a `/api/text-formatting/[id]`, `/api/assets/[id]`, `/api/creatives/[id]`, `/api/audiences/[id]` és `/api/topics/[id]` útvonal. Mind `makeItemRoute`, a 409 `{currentRow}`-t ad, és ez nem változik.
- Az `autosaveDue` (`src/lib/version-apply.ts`).
- Szerződés: REBUILD_SPEC §6.3, §6.3a, §6.4 és §8.2.

**Door:** kétirányú (`git revert`). Csak a klienst érinti, nincs séma- vagy szerverváltozás. Blast radius: napi használatú szerkesztők mindkét tenanton (asset/creative dialógus, audience/topic fejléc-dialógus, szövegformázó sorok). Deploy csak Robi szavára.

**Jóslat:**
- Ami változik: a mentés futása alatt gépelt szöveg megmarad, és a kurzor nem ugrik. A saját mentésre nem jön 409. Egy valódi ütközés mindhárom helyen conflict + Reload lesz, és nem ír vissza semmit. A szövegformázó soron is látszik a hiba.
- Ami nem változik: a szerver, a 400 ms-os debounce, a mentett mezők és a MessageEditor mentési útja.
- Ismeretlen: jsdom-os komponens-teszt még nincs a repóban. A `components` vitest projekt be van állítva, de nincs benne fájl, ezért az S1 a teszt-keretet is megadja.

**Seam:** B-nél a hook nyilvános felülete, a `components` vitest projektben (jsdom), `react-dom/client` + `act` és hamis `fetch` mellett, új függőség nélkül. A-nál ugyanez a teszt-mód, csak a komponenseken.

**Szeletek (B):**
- [x] S1 Piros tesztek a hookra (az öt szabály, köztük a saját visszhang esete), aztán maga a hook.
- [x] S2 A `TextFormattingRuleRow` átáll a hookra, és a soron megjelenik a hiba- és conflict-jelzés. Előbb piros teszt a soron: a futó mentés alatt gépelt szöveg megmarad.
  - Kész 2026-11-26: `src/lib/autosave.ts` (tiszta reducer, 28 teszt), `_components/useVersionedAutosave.ts`, `_components/SaveStatus.tsx` (közös `SaveIndicator` + `ConflictBar`; a MessageEditor is erre állt át). A 11 komponens-teszt a régi kódon mind piros volt, most zöld.
  - Két új testvér, mindkettő piros volt a régi kódon: (a) egy másik MC lokális szabályát a sor megnyitása 400 ms után csendben erre az MC-re írta át (`formattingMcScope`); (b) a szóközzel tárolt méretlista („300x250, 728x90”) megnyitáskor magától PATCH-et küldött. Most a diff a tárolt sor saját draftjához mér.
- [x] S3 A `HeaderDetailDialog` átáll a hookra; 409 → conflict-sáv Reloaddal (K2).
  - Kész 2026-11-26: `tests/components/header-detail-dialog.test.tsx`, 4 teszt, a régi kódon mind piros volt. A 409 után nem megy ki semmi a peer verzióján, és a Reload a tárolt sort veszi át. Egyszerre egy mentés fut, a közben gépelt szöveg a visszakapott verzión (If-Match 2) megy ki. Tiszta formon a peer újabb sorát PATCH nélkül átveszi. Az 1. sor késő válasza nem kerül a 2. sorra. A rekey a hook `adopt`-jával lép tovább.
- [x] S4 A `MediaEntityDialog` átáll a hookra; 409 → conflict + Reload; a léptetés közben érkező válasz nem írja át az új elemet.
  - Kész 2026-11-26: `tests/components/media-entity-dialog.test.tsx`, 3 teszt az `AssetDetailDialog`-on át, a régi kódon mind piros volt. A 200-as választ most a `queryKey` egyes számú kulcsán olvassa (`asset`/`creative`), ahogy a `makeItemRoute` küldi. Az archive/restore a hook tárolt sorának verzióját küldi.
- [x] S5 `MessageEditor.handleWriteError`: az elhagyott kártya hibája nem jelenik meg (a `SaveChange` viszi a sor id-ját).
  - Kész 2026-11-26: `tests/components/message-editor-left-card.test.tsx`, 2 teszt, a régi kódon mind piros volt. Egy új testvért is bezár: az elhagyott kártya késő sikeres mentése „Saved”-et villantott az új kártyán (`onSuccess` → `markSaved`).
- [x] S6 tsc, lint, `npm test` (az integrációs csomaggal együtt), a spec §6.3a, §6.4 és §8.2 frissítése a K2 szerint, bump-javaslat.
  - 2026-11-26: tsc tiszta. `npm test`: 139 fájl, 1339 teszt zöld (az integrációs csomaggal, `mm6-test-pg`). `npm run lint`: 0 hiba, 136 figyelmeztetés; az érintett fájlokban kevesebb, mint előtte (MessageEditor 20 → 18, MediaEntityDialog 4 → 0, az új fájlok tiszták).
  - A spec (Drive, `mm6-docs/REBUILD_SPEC.md`, a 2026-11-25-i fájl) öt helyen javult, mindegyik „(Robi, 2026-11-26; branch `claude/autosave-editors`, not deployed yet)” jelöléssel: §6.3a mentési szabály és reseed rule, §6.4 autosave, §6.3 Content sor (a szövegformázó sor mentése), §8.2 layer 2 (mind a négy szerkesztőre, a hookkal és a reducerrel). A Drive-másolat bájtra azonos a szerkesztettel (`cmp`).

Az S2–S4 egymástól független, de mindegyik az S1-re épül. B-nél a terv kódolás előtt Codex + Chief Architect review-t kap, mert új közös réteg, hacsak Robi nem mondja, hogy hagyjuk ki.

**Nem része, csak feljegyezve (kódból, nem ellenőrizve):** ha a MessageEditorban vagy a MediaEntityDialogban az utolsó gépelés után 400 ms-on belül lépsz másik elemre (vagy zárod be), az a változás nem megy ki, mert az időzítőt a sorváltás törli.

**Robi döntései (2026-11-26, „Igen, mehet B”):** K1 = B; K2 igen (a 409 a dialógusokban is terminális, csak Reload, és a spec §6.3a/§6.4 erre javul); K3 igen; K4 igen.

**Chief Architect (`~/agent-bus/answers/20261126-0945-mm6-versioned-autosave-hook.md`): OK with changes.** Beépítve:
- Az R1–R5 tiszta reducerbe kerül a `src/lib/autosave.ts`-be (az `autosaveDue` mellé), node-tesztekkel; a hook csak az időzítőt, a fetch-et és a state-et köti rá.
- R5: amíg mentés fut, vagy az állapot nem idle, a sor-propot figyelmen kívül hagyja (a saját mentés SSE-visszhangja megelőzheti a PATCH válaszát). „Tiszta” = a diff üres ÉS az állapot nem saving/error. Teszt: tiszta állapotban érkező peer-sor átvétel, PATCH nélkül.
- R2: elhagyott sor válaszánál az állapothoz nem nyúl, de az `onSaved` (invalidálás) lefut.
- R3: conflictban a draft látható marad; a Reload semmit nem küld. Teszt: Reload után nincs PATCH a következő szerkesztésig.
- Közös `ConflictBar` (csak props), és a MessageEditor is erre áll át ugyanabban a szeletben. Ugyanezért a három, betűre azonos `SaveIndicator` is egy közös komponens lesz; K2 után a dialógusok conflict-szövege úgyis a MessageEditoré lesz („Conflict — reload needed”).
- A hook legfeljebb 9 bemenetet kap; az `autosaveDue` `versionNo: null`-t kap.
- Sorrend: az S5 független és kicsi, mehet előre. A jsdom már devDependency (`^25.0.1`), új függőség nem kell.
- A <400 ms-os elvesztett szerkesztés lépéskor/bezáráskor ismert adatvesztési szél; Robi dönt (flush sorváltáskor/unmountkor), nem része ennek.

**Codex (`~/agent-bus/answers/20261126-0945-mm6-versioned-autosave-hook.codex.md`): OK with changes.** Beépítve:
- R2: a válaszhoz a sor kulcsa mellett egy szerkesztési generáció (`session`) is kell. Minden újratöltés (sorváltás) növeli, és csak az azonos generációjú válasz számít. Különben A → B → A után A régi válasza a régi listából újratöltött draft alá kerülne, és a következő autosave visszaírná a saját mentést. A fejléc-dialógus kulcsa `kind:id`. Elhagyott sor sikeres mentésénél az `onSaved` (invalidálás) fut.
- Minden átmenet specifikálva: a Save, a Cancel és az `adopt` sem lép ki a conflictból. Az időzítő a küldés pillanatában a reducerben újraellenőriz: conflict, sorváltás és kikapcsolt Autosave után sem küld. Az Autosave ezért a reducer állapotában van.
- Érték szerinti egyezés: a szövegformázó sor draftja a tárolt alakot tartja (`formattingScope` csv-szövegként, nem tömbként), így egy azonos értékű, újraépített draft nem számít változásnak. Erre regressziós teszt kerül.
- A reprodukció a hook előtt jön: a szövegformázó soron megvan (5 piros). A dialógusoknál is a mostani kódon kell pirosnak lennie, mielőtt átállnak. A kurzorugrást `selectionStart`-tal is ellenőrizni kell, nem csak az értékkel.
- A végén friss kontextusú diff/security review jön (a loop 6. lépése, nagy blast radius). A spec §6.3a „Reseed rule” bekezdése is frissül, nem csak a 409-es.
- K4 (Robi: igen): új szabálynál a létrehozás POST, amit a PATCH-hook magától nem fed le. A hook ezért kap egy `create` ágat: amíg nincs sor, a mentés POST, és ugyanaz a komponens marad mountolva, így a fókusz és a közben gépelt szöveg megmarad. Előbb piros teszt a mostani kódon.

**Piros előbb (S2 reprodukció, a mostani kódon):** `tests/components/text-formatting-rule-row.test.tsx`, 5/5 a jósolt tünettel bukik. A mentés alatt gépelt „c” eltűnik (`expected 'ab' to be 'abc'`, ez a kurzorugrás), soha nem megy ki, egy második PATCH is elindul a futó mentés mellett, és sem `save-indicator--error`, sem `--conflict` nincs. Ehhez a `TextFormattingRuleRow` és a `FormattingRule` exportot kapott.

**Kérdések Robinak:**
- K1: A vagy B? Ajánlom: B.
- K2: A két dialógusban is terminális legyen a 409, csak Reloaddal (mint a §8.2-ben és a MessageEditorban), és a spec §6.3a/§6.4 „Refreshed” sorát erre javítsam? Ajánlom: igen, mert a mostani „Refreshed” viselkedés csendben visszaírja a másik felhasználó mezőit.
- K3: A szövegformázó soron hibánál és conflictnál egy kis jelzés kerüljön a sor mellé a meglévő `save-indicator` osztállyal, conflictnál „Reload” linkkel? Ajánlom: igen.
- K4: Új szabály-sor mentésekor a draft sor kicserélődik a tárolt szabályra. Ilyenkor elveszik a fókusz és a közben gépelt karakter (kódból, nem ellenőrizve). Ez is kerüljön bele az S2-be? Ajánlom: igen, ha gépelés közben ezt is látod.

**Review (2026-11-26)**

*Jóslat és eredmény:*
- Bejött: a mentés futása alatt gépelt szöveg megmarad, és a kurzor nem ugrik (`selectionStart`-tal is tesztelve). A saját mentésre nem jön 409, a valódi ütközés mindhárom helyen conflict + Reload, és nem ír vissza semmit. A szövegformázó soron látszik a hiba és a conflict.
- Nem változott: a szerver, a 400 ms-os debounce és a mentett mezők. A MessageEditor saját mentési útja is maradt; ott csak az S5-ös őr került be, plusz a közös `ConflictBar` és `SaveIndicator`.
- Az ismeretlen: a jsdom-os keret (`tests/components/dom.ts`) új függőség nélkül megvan; csak egy `ResizeObserver`-csonk kellett hozzá.
- Amit a terv nem látott előre, négy testvér, mind piros volt a régi kódon:
  - egy másik MC lokális szabályát a megnyitás csendben átírta;
  - a szóközös méretlista magától PATCH-et küldött;
  - a MediaEntityDialog a 200-as választ is rossz kulcson olvasta volna;
  - az elhagyott kártya késő „Saved”-je az új kártyán villant.

*Friss kontextusú diff/security review: „OK with changes”.* Négy pontot javítottam, mindegyikre előbb piros teszt jött (egy reducer-teszt és négy komponens-teszt):
1. **(közepes)** Ha a hook egy 200-as választ nem tud elolvasni (nem JSON a törzs, vagy hiányzik a mentett sor), a mentés örökre „Saving…” maradt, és utána semmilyen mentés nem indult, a kézi Save sem. Ennek az oka: a `.then(ok, err)` nem kapja el az `ok`-ban dobott hibát. Most a kérés minden kimenete egyetlen eseményként jön vissza, az olvashatatlan válasz is „Save failed”, és a következő változás újra küld.
2. Conflictban a két dialógus Save és Cancel gombja tiltott (Autosave kikapcsolva). Eddig nem csináltak semmit, mert a conflictból csak a Reload vezet ki; a MessageEditor Save gombja már eddig is így viselkedett.
3. A szövegformázó sor Reloadja frissíti a `["text-formatting"]` listát, mint a dialógusok, így az előnézet a tárolt szabállyal formáz.
4. A reducer `adopt` ága is lefuttatja az `undue`-t: ha az átvett sor már a draftot tartja, az állapot nem marad „saving”. Ma nem elérhető, de a reducer így minden eseményre helyes.

Security: nincs új végpont (a `POST /api/text-formatting` megvolt). Az If-Match a szerver verziószáma, a hibaszöveg React `title`-ként jelenik meg.

*Ellenőrzés a javítások után:* tsc tiszta. Unit + components: 55 fájl, 563 teszt zöld. A módosított fájlok lintje: 0 hiba, 24 figyelmeztetés, mind változatlan sorokon. A teljes `npm test` az integrációs csomaggal a javítások után: 139 fájl, 1344 teszt zöld (előtte 1339, plusz az 5 új).

*A spec:* REBUILD_SPEC (Drive, a 2026-11-25-i fájl) §6.3, §6.3a, §6.4 és §8.2 frissítve, „not deployed yet” jelöléssel. Deploy után ezt a jelölést le kell venni.

*Nyitott, nem része ennek (Robi dönt; kódból követve, nem futtatva, ha nincs másképp írva):*
- **Régi, talán komoly:** a csatornából képzett audience-sorok (`channelToAudience`, beégetett `version: 1`) a `HeaderDetailDialog`-ban nyílnak meg, és a `/api/audiences/<csatorna-id>`-ra autosave-elnek. A csatorna- és az audience-id ütközhet (`MatrixGrid.tsx:208-211`). Ha az azonos id-jú audience 1-es verzión van, a mezőit felülírja. Ha nem, conflict jön, és a Reload egy idegen audience-t tölt be. Az `isChannelRow` csak a Delete gombot rejti el. A régi kód rosszabb volt (rebase, majd újraküldés). Saját szeletet érdemel. → Terv és piros tesztek: lent, „Fejléc-dialógus: a csatorna-sor egy idegen audience-re ír”.
- A → B → A egy mentés ideje alatt: visszatérve a draft a lista régi A-sorából töltődik újra. Ha azonnal gépelsz, a mentés a régi verzión megy ki, és a saját mentésre jön egy „Someone else saved…” conflict. Nem ír felül semmit, de félrevezető. A reviewer saját teszttel futtatta.
- Új szabály törlése, amíg a létrehozó POST fut: a sor később visszajön (a régi kód is így viselkedett). A szövegformázó DELETE 409-e néma (régi).
- Autosave kikapcsolva: amíg az elhagyott elem mentése fut, a Save némán nem csinál semmit (R1), és az állapot idle-t mutat.
- A dialógusokban Autosave ON mellett hibánál nincs Save gomb (a MessageEditorban van).
- A 400 ms-on belüli utolsó szerkesztés léptetéskor vagy bezáráskor elveszik (lásd fent; flush sorváltáskor/unmountkor).
- A `DimensionGrid/useRowAutosave.ts` külön cellamentés, nem állt át.
- Ha egy létrehozott slot szabályát máshol archiválják, újramountoláskor create módba eshet vissza (szélső eset).
- Nincs teszt a rekey `adopt`-ra és az archive/restore verziójára.

*Bump:* `6.137.0` → `6.138.0` (minor), Robi: „Yes, bump 6.138.0”. A `package.json` kézzel van átírva, a lockfile érintetlen, és van CHANGELOG-sor. Ok: látható viselkedésváltozás. A 409 a dialógusokban terminális, conflict-sávval, a szövegformázó soron hiba- és conflict-jelzés van.

*Lecke, javaslat (Robi dönt):* minden új autosave-es szerkesztő egy verziózott sorra a `useVersionedAutosave`-et használja, ne saját ciklust. A szabályokat a `tests/unit/autosave.test.ts` önmagában is ellenőrzi. Egy sor a `ui.md`-be vagy az AGENTS.md „Workflow notes” részébe arról, hogy új szerkesztő ezt használja.
