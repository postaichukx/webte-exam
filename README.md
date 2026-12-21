# Iskra · Zápalkové hlavolamy

Slovenská hra pre WEBTE1, ZS 2026/2027. Osemnásť hlavolamov tvorí tri kategórie po šesť úloh. Cieľom je splniť zadanie presne určeným počtom presunov.

## Spustenie

Na vývoj použi Node.js (overené s verziou 24) a npm. V koreňovom priečinku pri prvom spustení nainštaluj závislosti a spusti Vite.

```sh
npm ci
npm run dev
```

Pri ďalšom spustení stačí `npm run dev`. Otvor adresu z terminálu, zvyčajne [lokálnu hru](http://127.0.0.1:5173/). Server ukončíš cez Ctrl+C.

V spoločnej verzii sa načítavajú lokálne súbory oboch častí. V samostatnej vetve B číta Vite pri štarte šesť súborov A z lokálneho odkazu `origin/feature/a-board` bez úpravy pracovného stromu. Pre novú verziu A spusti `git fetch origin` a reštartuj Vite. Ak odkaz chýba, potrebuješ klon s vetvou A alebo spoločný zdrojový strom.

Pri vývoji sa service worker neregistruje, aby sa zobrazovali aktuálne zmeny. Pre offline kontrolu použi spoločné statické súbory na samostatnej adrese cez HTTPS alebo lokálny HTTP server. Na školskom serveri netreba Node.js ani zostavenie cez Vite.

## Ovládanie

- Zvoľ Číslice, Rímske čísla alebo Logiku. Ťahaj myšou alebo prstom. Po výbere mení tlačidlo Otočiť uhol. Na vyznačenom mieste zápalku pusť. Otočenie okolo rovnakého stredu potvrď tlačidlom. Pri krížení uchop zápalku za koniec.
- Nápoveda odkryje radu. Ukázať riešenie dočasne uzamkne dosku a zobrazí prvý vzor. Späť do hry obnoví stav. Hra prijíma všetky uvedené riešenia. Odznova vynuluje pokus. Ďalšia úloha vyradí aktuálne ID do konca kola aj pri preskočení.
- Nahrať video zaznamenáva len plátno. Použi Zastaviť a Stiahnuť video. Najnovší záznam zostáva dostupný aj po zmene úlohy, kým ho nenahradí ďalší alebo neobnovíš stránku. Formát a dostupnosť závisia od MediaRecorder a captureStream.
- Hore zapni Mobilné gestá a povoľ prístup. Z rovnej polohy nakloň telefón doľava pre riešenie. Dve krátke zatrasenia s prestávkou v priebehu sekundy spustia nový pokus. Rovnakým tlačidlom gestá vypneš. Pri chýbajúcich údajoch alebo zamietnutí použi tlačidlá.
- Odkaz Ako hrať vedie k pravidlám. Tlač stránky obsahuje iba návod s aktuálnym zadaním. Kláves Tab presúva fokus medzi ovládacími prvkami. Na presun zápalky treba ukazovateľ alebo dotyk.

## Údaje a pridávanie úloh

Do poľa v `data/a.json` alebo `data/b.json` pridaj ďalší objekt podľa existujúcej úlohy. Zachovaj platný JSON bez koncovej čiarky. Ako príklad viacerých odpovedí slúži B-N01.

| Pole | Význam |
| --- | --- |
| id | Neprázdny reťazec jedinečný v oboch súboroch. Pri zmene významu úlohy daj nové ID. |
| category | numeric, roman alebo logic |
| title, instruction, hint | Slovenský názov, presné obmedzenia a rada |
| moves | Kladný celý počet presunov |
| slots | Povolené pozície vrátane voľných a nesprávnych. Každá má miestne jedinečné id, stred x a y na ploche 800 × 500 a angle v stupňoch v smere hodinových ručičiek modulo 180. Dĺžka je 80. |
| start | Rôzne ID obsadených pozícií na začiatku |
| solutions | Neprázdne pole konečných stavov rovnakej veľkosti ako start. Poradie ID nehrá úlohu. |

Skontroluj dosiahnuteľnosť každého riešenia a vyskúšaj chybný ťah. Aplikácia odvodzuje počty z dát. Kontrola pôvodného počtu v baliacom skripte A sa vzťahuje na odovzdávaných 18 úloh. Rozhranie dosky opisuje [kontrakt](docs/contract.md).

## PWA a školský server

1. Na školský HTTPS server nahraj obsah spoločnej verzie do jedného adresára so zachovanými relatívnymi cestami. V koreni majú byť index.html, sw.js, manifest.webmanifest, README.md, PROMPTS.md a adresáre css, js, icons, data a docs.
2. Otvor skutočnú adresu adresára s koncovým lomítkom. Over stav 200, správne typy JavaScriptu, JSON a manifestu, rozsah registrácie a obe ikony. Pre sw.js povoľ opätovné overenie na serveri. Konkrétna adresa zatiaľ nie je potvrdená.
3. Po prvom úspešnom uložení skús opätovné otvorenie bez siete. Inštalácia závisí od prehliadača. Pri zmenách programu zvýš verziu v sw.js a doplň prípadné nové cesty. Zavri všetky karty hry a otvor ju znova. JSON sa pri pripojení načíta zo siete aj bez zvýšenia verzie.
4. Postup zostáva v localStorage daného pôvodu a profilu. Po vymazaní dát stránky sa stratí. Ak prehliadač zápis odmietne, hra pokračuje v pamäti. Pri nedostupnom úložisku offline režim nemusí fungovať.

## Overenie a rozdelenie práce

V spoločnom zdrojovom strome spusti `node --test tests/a/*.mjs tests/b/*.mjs`. Pre samotnú časť B spusti `npm test`. Voliteľný test s bežiacim serverom, balíkom Playwright pre Node, Google Chrome a Firefoxom pre Playwright spustíš cez `node tests/b/browser.cjs http://127.0.0.1:5173/ --dev`. Na statickom serveri uveď jeho adresu s koncovým lomítkom a vynechaj `--dev`, aby sa overil aj offline režim. Testy nie sú súčasťou odovzdávaného ZIP.

- A vytvoril [dosku a video](docs/part-a.md), [deväť úloh A](docs/puzzles-a.md), testy dosky a prípravu archívu.
- B vytvoril [rozhranie, hernú logiku, gestá a PWA](docs/part-b.md), [deväť úloh B](docs/puzzles-b.md), integračné testy a README. Výsledky a zostávajúce kontroly sú v dokumentácii časti B.

[Integračná kontrola podľa jedenástich požiadaviek a siedmich oblastí hodnotenia](docs/review-b.md) uvádza overené verzie, postupy a zostávajúce skúšky na školskom serveri. Pri aktualizácii dát worker overuje aj jedinečnosť ID voči druhému súboru. Chybné dáta sa zobrazia ako chyba online, posledné platné údaje zostanú dostupné offline.

## Použitie umelej inteligencie

Pri oboch častiach bol použitý OpenAI Codex na návrh úloh, programovanie, testy a dokumentáciu. V časti B vytvoril aj grafiku ikony, štýly a pravidlá hry. Vstupy zaznamenávajú [denník A](docs/prompts-a.md) a [denník B](docs/prompts-b.md). Skript A ich pri balení spojí do [PROMPTS.md](PROMPTS.md) v koreni ZIP. Za vysvetlenie implementácie a odovzdaný výsledok zodpovedajú členovia tímu.
