# Iskra · časť B

## Ako funguje jeden ťah

Pri B-N01 je na ploche 3 < 3. Hráč presunie pravú dolnú zápalku ľavej číslice z lc na le. Doska A vráti cez onChange nové obsadené ID. Funkcia move v js/game/game.js skontroluje počet a jedinečnosť ID, existenciu pozícií a zmenu práve jednej zápalky. Zvýši počítadlo. Pri presnom limite hľadá medzi solutions stav, ktorému nechýba žiadne obsadené ID. Pri rovnakej veľkosti množín to znamená zhodu. Preto vyhrá 2 < 3 aj 3 < 5.

V js/app.js funkcia render uzamkne dokončenú dosku, oznámi výsledok a uloží postup. Náhľad používa load a setLocked bez volania move. Pôvodný stav a počet ťahov zostávajú v round. Pri návrate alebo obnovení stránky zobrazíme uloženú hru. Odznova vytvorí nový round. Pri výmene úlohy najprv zrušíme pôvodnú dosku cez destroy.

## Poradie a obnovenie

Každá kategória má vlastný kľúč iskra.v1. s príponou podľa kategórie. Kľúč iskra.v1.category určuje posledný výber. Front queue začína aktuálnou úlohou, done obsahuje vyradené ID. Ďalšia úloha presúva prvé ID do done. Pri obnovení vynecháme odstránené ID, pridáme premiešané nové a ponecháme existujúce poradie. Prázdny front začne ďalšie kolo premiešaním Fisherovým-Yatesovým algoritmom. Neplatný rozrobený stav nahradíme začiatkom úlohy. Chybný JSON v úložisku alebo zamietnutie zápisu hráča upozorní a neblokuje hru.

## Gestá a offline režim

Po stlačení tlačidla žiadame povolenia oboch rozhraní, ak ich prehliadač vyžaduje. Náklon sa aktivuje po vyrovnaní pod 12° a reaguje pod −32°. Pri pohybe sledujeme veľkosť zrýchlenia, prípadne odchýlku od gravitácie. Impulz nad 14 m/s² musí klesnúť na 4 m/s² alebo menej do 240 ms. Potrebujeme pokoj aspoň 90 ms pred impulzom a dva začiatky vzdialené 260 až 1050 ms. Po resete platí prestávka 1300 ms. Prahy treba overiť na telefóne.

Service worker uloží všetky herné zdroje naraz. Nová verzia počká na zatvorenie starých kariet. Pri aktivácii vymaže len staršie verzie pre vlastný rozsah. Program číta z pamäte cache, oba JSON skúša najprv zo siete. Pri výpadku použije uloženú odpoveď.

## Aktuálna kontrola s A na 0290fac

[Nezávislý prehľad kontrol](review-b.md) zahŕňa opakovanie testov po zmenách A. Worker v4 je modul, ktorý pred uložením údajov používa rovnakú funkciu validate ako aplikácia. Detektor otrasov pri prerušení krátkej pauzy ruší začiatok merania pokoja.

## Prvá integračná kontrola 21. 12. 2026

Lokálna kontrola v podadresári /iskra/ a následne v samostatnom pracovnom strome /skuska/ s časťou A na 1b066bd. Dočasné zlúčenie prešlo bez konfliktov a bez vytvorenia spoločného commitu. Pre každý riadok bol očakávaný výsledok po poslednom presune stav won a uzamknutá doska. Tabuľka uvádza úspešné varianty zo všetkých riešení. V týchto postupoch sa neprejavila chyba.

| Úloha | Chrome 159 | Firefox 159 |
| --- | --- | --- |
| A-N01 | 1/1 | 1/1 |
| A-N02 | 2/2 | 2/2 |
| A-N03 | 2/2 | 2/2 |
| A-R01 | 2/2 | 2/2 |
| A-R02 | 2/2 | 2/2 |
| A-R03 | 1/1 | 1/1 |
| A-L01 | 1/1 | 1/1 |
| A-L02 | 1/1 | 1/1 |
| A-L03 | 2/2 | 2/2 |
| B-N01 | 2/2 | 2/2 |
| B-N02, B-N03, B-R01 až B-R03, B-L01 až B-L03 | 8/8 | 8/8 |

- Test prehliadačov použil myš, nápovedu, nesprávny presun, reset, náhľad a návrat, obnovenie B-N03 po prvom ťahu, prepínanie, tlačové štýly a offline obnovenie. Pri šírkach 320, 390, 768 a 1280 px nebolo vodorovné pretečenie.
- V Chrome prešiel emulovaný dotyk, simulované zamietnutie povolenia, náklon a jeden aj dva impulzy. Tlač B-N01 do A4 vytvorila jednu stranu návodu bez menu a dosky.
- Cache obsahovala 17 ciest vrátane oboch vstupov do hry, všetkých modulov dosky, štýlov a dát. V testovacej kópii prešla výmena v1 a neskôr v2 za skúšobnú v22 aj pridanie siedmej číselnej úlohy cez JSON online a potom offline. Finálna hra nemá testovací duplikát. Pri integračnom teste sa nevyskytla HTTP chyba.
- Lokálny Nu Html Checker s voľbou --also-check-css pre index.html, css/app.css a css/board.css skončil bez hlásení. Nezávislá validácia cez online službu W3C CSS neprebehla.
- Zostáva fyzický telefón a tablet, školský HTTPS, inštalácia na zariadení a opakovanie kontrol po spoločnom zlúčení a rozbalení finálneho ZIP.

### Doplnené kontroly na spoločnej doske

- V Chrome aj Firefoxe sme pre opakovateľnosť nastavili prvé tri ID v dočasnom profile na B-N01, A-N01 a B-N03. Po dvoch výhrach a prvom ťahu tretej úlohy sme prepli kategóriu, vrátili sa a zatvorili celý prehliadač. Nový proces s rovnakým profilom obnovil úlohu 3 zo 6 s jedným ťahom. Po náhľade a návrate druhý ťah priniesol výhru. Ďalšie tri ID sa neopakovali a nový cyklus začal na 1 zo 6. Samostatný priechod všetkých úloh používal náhodné poradie.
- Po začatí záznamu test opäť zvolil aktívnu kategóriu. Nahrávanie pokračovalo. Po zastavení a prechode na ďalšiu úlohu zostal odkaz s pôvodným ID. Oba prehliadače stiahli neprázdny súbor a prehrali video z odkazu.
- V jednom behu Firefoxu pri A-N03 test po výbere zvislého ramena opäť stlačil stred plusu a započítal sa iba jeden z dvoch ťahov. Presný priesečník neurčuje jednoznačné rameno. Po uchopení mimo stredu podľa návodu prešli oba varianty. Potvrdená chyba dosky A sa nezistila.

## Odovzdanie časti A

Pre archív zahrň index.html, sw.js, manifest.webmanifest, README.md, css/, icons/, js/, data/, docs/ a vygenerovaný PROMPTS.md. Denník B je v docs/prompts-b.md. Pracovné testy ani Git bundle do archívu nepatria.
