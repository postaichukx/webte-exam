# Iskra – hracie pole a video

## Zapojenie

Do stránky vlož `<div id="board-root"></div>`, načítaj `./css/board.css` a importuj `createBoard` z `./js/board/index.js`. Pre offline režim treba uložiť aj `draw.js`, `geometry.js` a `video.js` z toho istého adresára a `./data/a.json`. V README treba uviesť použitie OpenAI Codex na kód, úlohy, testy a dokumentáciu časti A. Záznam je v [prompts-a.md](prompts-a.md).

```js
const board = createBoard(document.querySelector('#board-root'), {onChange})
board.load(puzzle)
```

Počas tej istej úlohy volaj `load(puzzle, state)` aj pri obnovení alebo ukážke. Neplatný počet, neznáme alebo opakované ID vyvolajú chybu. Pri poškodenom uložení môže aplikácia načítať počiatočný stav. Zámok zostáva aktívny až do `setLocked(false)`. Pred ďalšou úlohou zavolaj `destroy()` a vytvor nové pole. Počítanie ťahov, porovnanie množín ID a ukladanie pokroku robí aplikácia B.

## Jeden ťah od prsta po výsledok

1. Na A-N01 ťukni na hornú zápalku číslice 7. Prevod súradnice x je (clientX − ľavý okraj) × 800 / zobrazená šírka. Podobne pre y a 500. Rozlíšenie plátna sa prispôsobuje hustote pixelov nezávisle od tejto mapy.
2. V geometry.js premietame vektor od stredu zápalky k prstu na os zápalky a kolmo na ňu. Za koncom úsečky započítame aj vzdialenosť nad 40 jednotiek. Vyhráva najbližšia úsečka. V strede kríža môže byť zhoda, preto sa každé rameno dá chytiť za jeho koniec.
3. Otočiť zmení iba náhľad. Cez prerušované čiary vidno voľné miesta daného uhla vrátane nesprávnych možností. Pri voľnej pozícii s rovnakým stredom možno otočenie potvrdiť tlačidlom.
4. Potiahni zvislú zápalku na mínus. Pointer capture udrží udalosti aj za okrajom. Pri pohybe zachováme vzdialenosť prsta od stredu. Pustenie mimo poľa, obsadený cieľ alebo zrušenie dotyku obnoví pôvodné rozloženie. Posúvanie stránky je vypnuté len na plátne.
5. Pri platnom pustení nahradíme ID la za cross. Až teraz zavoláme onChange s kópiou stavu. Na plátne je 1 + 2 = 3. Zoznam ďalších postupov je v [puzzles-a.md](puzzles-a.md).

## Video

Nahrať video spustí záznam obrazu plátna bez mikrofónu a kamery. Vyberá sa podporovaný WebM alebo MP4. Aj bez pohybu obnovujeme obraz každých 200 ms. Po Zastaviť vytvoríme Blob z častí prijatých cez dataavailable. Prípona vychádza z typu záznamu. Pred prechodom na inú úlohu možno video stiahnuť, odchod z poľa tiež ukončí nahrávanie. Posledný záznam zostáva v pamäti do nového úspešného záznamu alebo obnovenia stránky. Každé pole spravuje vlastnú dočasnú URL. Pri zániku ju zruší a uvoľní časovače, stopy aj poslucháče.

## Kontrola

Z koreňa spusti `python3 -m http.server 8000` a otvor [testovaciu stránku](http://localhost:8000/tests/a/demo.html). Výpis stavu a výber úloh patria iba k testu.

- `node --test tests/a/*.mjs` na Node 25 overí geometriu, stavy a dáta.
- Pre voliteľný test prehliadačov použi Python s balíkom playwright, nainštalovaný Google Chrome a `python3 -m playwright install firefox`. Pri bežiacom serveri spusti `python3 tests/a/browser.py`.
- V Chrome a Firefoxe prešlo 14 riešení pri šírkach 320, 768 a 1280 px, test zámku, otočenia na mieste, neplatného pustenia, stiahnutia a prehrania videa aj opakovaného nahrávania. Chrome navyše prešiel emuláciou dotyku vrátane zrušenia. Fyzický telefón ani tablet neboli testované.

## Po integrácii

Skontrolujte README, oba denníky vrátane plánovania, zoznam súborov a zdrojové súbory kvôli citlivým údajom. Príkaz `python3 tests/a/build_zip.py SHA priezvisko` používa dohodnutý commit a potvrdené priezvisko. Zahrnie dokumentáciu a herné súbory, spojí denníky do PROMPTS.md a overí integritu archívu. Existujúci ZIP neprepíše. Rozbaľte ho do čistého priečinka, spustite cez HTTP, overte všetkých 18 úloh a potom otestujte aj školskú adresu cez HTTPS.
