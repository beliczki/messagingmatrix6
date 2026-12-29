## 2026-12-29 — Szerver-IP a nyilvános repóban (takarítás, Robi döntésére vár)

Az infra-map szabálya szerint IP-cím nem kerülhet repófájlba, mert az MM6 nyilvános. Egy szerver IP-címe mégis az `origin/main`-en van: `tasks/done/2026-12-17-handstand-flow-a-kulonleges-elonezetek-melle.md`, 7. sor (a 6.144.1 push előtt is ott volt). A 6.144.1 kiadás jelezte, nem javította.

- Egy javító commit kiveszi a fájlból, de az előzményből nem. Az előzmény átírása vagy a repó privátra állítása Robi döntése.
- Ugyanilyen kérdés a helyi `main` `667c216` commitja (kreatívszámok, éles rekordazonosítók, munkamappák): nincs pusholva, Robi döntésére vár.
