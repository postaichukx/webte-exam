# Iskra – integračná kontrola B, 21. 12. 2026

[Draft PR B](https://github.com/postaichukx/webte-exam/pull/2) a [Draft PR A](https://github.com/postaichukx/webte-exam/pull/1) majú spoločný základ 1153018. Kontrola používala A na 0290fac, aplikačný kód B na 9896716 a rozšírené testy B na fa476bb. Presný odovzdaný commit s dokumentáciou je v PR B. Obe časti sa spojili bez konfliktov v oddelenom pracovnom strome s odpojeným HEAD, bez spoločného commitu. Statická hra bežala v podadresári /skuska/. Vite slúži na vývoj.

## Jedenásť požiadaviek ZP.pdf

| Č. | Kontrola | Výsledok |
| --- | --- | --- |
| 1 | Responzívna stránka a grafika | V Chrome a Firefoxe pri 320, 390, 768 a 1280 px nebolo vodorovné pretečenie. Všetky riešenia sa dali zahrať myšou aj pri 320 px. Telefón a tablet boli zastúpené iba testovacími rozmermi a emuláciou. |
| 2 | Zápalky, pohyb, otáčanie a prekrytie | Kresba používa elipsu pre hlavičku. A-N01 vytvorí plus. A-R03 vyžaduje potvrdenie oboch otočení. Prešli skúšky malého posunu, návratu do stredu, obsadeného cieľa, pustenia mimo plochy a zrušenia emulovaného dotyku. |
| 3 | Opakovanie hry a voľba | Výber troch kategórií a prechod po šiestich rôznych ID do nového kola prešli. |
| 4 | Obsah kategórií | 6 číselných, 6 rímskych, 6 logických úloh. |
| 5 | Dáta a alternatívy | Dva súbory JSON, 18 jedinečných ID, 24 koncových stavov. Skúšobné siedme ID v číselnej kategórii fungovalo aj offline. Duplikát vyvolal hlásenie. |
| 6 | Náhodné poradie | Kontrola Fisherovho-Yatesovho miešania v kóde a 50 cyklov na kategóriu bez duplicít. Test nehodnotí štatistickú rovnomernosť. |
| 7 | Prerušenie hry | Po dvoch výhrach a jednom ťahu B-N03 nasledovala zmena kategórie, návrat, ukončenie procesu a nový proces s rovnakým profilom. Obnovil sa stav 3 zo 6, 1 z 2 ťahov. Po dokončení nasledovali tri zostávajúce ID. |
| 8 | Výhra, nápoveda, riešenie, reset a gestá | Overený presný počet ťahov, chybné riešenie, zámok a návrat z náhľadu bez výhry. Chrome s emuláciou overil zamietnutie, tlačidlá, náklon a jeden aj dva impulzy. Reálne senzory čakajú na kontrolu. |
| 9 | Video | Chrome a Firefox stiahli a prehrali záznam po zmene úlohy. Test A navyše prehral stiahnutý súbor s viacerými rozdielnymi snímkami a opakoval nahrávanie. |
| 10 | Pravidlá a tlač | Návod obsahuje aktuálnu úlohu, gestá, otáčanie aj video. V tlačovom režime sa nezobrazuje doska ani navigácia. PDF z Chrome pre B-N01 má jednu stranu A4. |
| 11 | Názov a ikony | Iskra v stránke aj manifeste. Offline sa dekódovala SVG ikona a PNG 192 × 192 aj 512 × 512. |

## Kontrolná tabuľka hodnotenia

Body sú maximá podľa PDF. Skutočné hodnotenie udeľuje vyučujúci.

| Oblasť | Maximum | Dôkaz alebo zostávajúca kontrola |
| --- | ---: | --- |
| Responzivita a drag and drop | 10 | Myš a emulovaný dotyk prešli. Overiť fyzický telefón a tablet. |
| JSON | 6 | Schéma, pridanie, odstránenie, duplicity, alternatívy a obrátené poradie ID. |
| PWA | 8 | 17 zdrojov offline, podadresár a aktualizácia. Overiť inštaláciu a školské HTTPS. |
| Video | 10 | Záznam pohybu, stiahnutie, prehratie a prechod na ďalšiu úlohu v oboch prehliadačoch. |
| Mobilné senzory | 6 | Syntetické vstupy prešli. Potrebná skúška na telefóne. |
| Pokračovanie, opakovanie, pomoc, pravidlá a tlač | 10 | Obnovenie profilu, fronty, náhľady, reset a tlač overené. |
| Celková funkčnosť a grafika | 10 | Všetky úlohy a ikony fungovali. Atraktivita je vecou hodnotenia. |
| **Spolu** | **60** | **Bez odhadu priznanej známky.** |

## Výsledky a opravy

- Node 24 spustil 22 úspešných testov v spoločnom strome. Chrome 159 a Firefox 159 prešli každý 14 riešení A a 10 riešení B. Dve možnosti mali A-N02, A-N03, A-R01, A-R02, A-L03 a B-N01. Ostatné ID mali po jednom riešení. [Postupy A](puzzles-a.md) a [postupy B](puzzles-b.md) uvádzajú konkrétne presuny.
- Samostatný test zámku zavolal load dvakrát po setLocked(true). Pokus o presun nezmenil stav ani počet volaní. Po setLocked(false) ten istý presun vyvolal práve jedno onChange. Úprava kópie z getState neovplyvnila dosku.
- **Oprava B v js/game/gestures.js.** Pri jednom dlhšom otrase sa krátky pokles na 10 ms predtým počítal do pauzy aj po návrate k vysokému zrýchleniu. Regresný test pred opravou vyvolal jeden neželaný reset, po oprave nula. Oddelené impulzy stále vyvolajú reset.
- **Oprava B v sw.js a js/app.js.** Pôvodný worker vedel nahradiť funkčné dáta poľom s duplicitným ID. V skúšobnej kópii sme pridali platné siedme ID, potom duplikát B-N01 a odpojili sieť. Pred opravou zostala chyba aj offline. Modulový worker teraz používa spoločnú validáciu aj voči druhému súboru. Online vidno chybu a offline zostáva sedem funkčných úloh. Skúšobná aktualizácia v4 na v99 po zatvorení starej karty odstránila predošlú cache. Testovacie ID ani v99 nie sú v zdrojových dátach.
- **Časť A.** Na 0290fac sa nepotvrdila chyba vyžadujúca zásah A. Pri krížení treba ťahať za rameno mimo spoločného stredu. Pôvodný problém výberu v strede plusu bol v automatizácii B. Priamy DOM test používa aktuálnu rolu timer.
- Lokálny Nu Html Checker s --also-check-css pre index.html, css/app.css a css/board.css skončil s kódom 0 bez hlásení. Samostatná online služba W3C CSS použitá nebola.

## Reprodukcia

V integrovanej kópii spusti na statickom HTTP serveri hru zo spoločného adresára. URL v príkazoch nahraď príslušnou adresou. Pre testy prehliadačov treba nainštalovaný Google Chrome, Playwright a jeho Firefox. Test A používa Python Playwright, testy B Node Playwright. Samotná hra tieto balíky nepotrebuje.

```sh
node --test tests/a/*.mjs tests/b/*.mjs
node tests/b/lock.cjs http://127.0.0.1:8276/skuska/
node tests/b/browser.cjs http://127.0.0.1:8276/skuska/
node tests/b/browser.cjs http://127.0.0.1:8276/skuska/ --narrow
python3 tests/a/browser.py http://127.0.0.1:8276/skuska
```

## Pre A pred zabalením

- Spoločné súbory hry sú index.html, manifest.webmanifest, sw.js, css/app.css, css/board.css, js/app.js, js/game/{game,gestures}.js, js/board/{index,geometry,draw,video}.js, data/{a,b}.json, icons/iskra.svg a icons/{192,512}.png. Cache obsahuje tieto zdroje okrem samotného workera a navyše adresu adresára.
- Priložiť README.md, docs/ s oboma denníkmi a vygenerovaný PROMPTS.md v koreni. Overiť aj prípadné samostatné prompty z plánovania. Aktuálny skript A zahrnie tiež package.json, package-lock.json a vite.config.js. Na statické hranie sa nepoužívajú. Nepribaľovať node_modules, .git, .idea ani pracovné profily.
- A ešte vytvorí ZIP zo schváleného spoločného commitu. Zostáva skúška rozbaleného archívu, HTTPS na školskom serveri, fyzického telefónu a tabletu, inštalácie a aktuálnosti offline verzie po nasadení. Skontrolovať typ JavaScriptu pre modulový sw.js a jeho import js/game/game.js. Finálny ZIP ani nasadenie neboli súčasťou tejto kontroly.
