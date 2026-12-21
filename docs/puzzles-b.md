# Návrhy úloh B

Porovnané s návrhmi A z e39640e aj s dátami z 1b066bd. B-R02 rozdeľuje kríž, aby sa neopakoval presun jednotky z A-R02. Náročnosť rastie od 01 po 03.

| ID | Začiatok | Cieľ a princíp |
| --- | --- | --- |
| B-N01 | 3 < 3 | 2 < 3 alebo 3 < 5, zmena jednej číslice |
| B-N02 | 8 > 9 | 9 > 8, prenos medzi číslicami |
| B-N03 | 0 < 0 | 6 < 9, zmena oboch núl |
| B-R01 | X < V | X > V, obrátenie porovnania |
| B-R02 | X < IX | II < IX, rozdelenie kríža na dve jednotky |
| B-R03 | IV > IX | VI < IX, zmena ľavého čísla aj porovnania |
| B-L01 | Neúplný šesťuholník s priečkou | Uzavrieť obvod |
| B-L02 | Šípka doprava | Obrátiť smer bez posunu drieku |
| B-L03 | Nesúmerné vetvy | Doplniť zrkadlový obraz ľavej strany |

## Ťahy podľa ID pozícií

Každá šípka znamená presun na voľnú pozíciu vrátane potrebného otočenia.

- B-N01 — lc → le alebo rb → rf. Z trojky sa jedným vnútorným presunom dá urobiť iba 2 alebo 5. Na ľavej strane vyhovuje iba 2, na pravej iba 5.
- B-N02 — le → re. Osmička nemá miesto navyše, deviatka sa musí doplniť na 8. Väčšia je iba 9.
- B-N03 — lb → lg, re → rg. Z každej nuly vznikne 6 alebo 9, ostrá nerovnosť určuje poradie.
- B-R01 — lt1 → gt2, lt2 → gt1. Vodorovná čiara sama nevytvorí platné porovnanie.
- B-R02 — x1 → i, x2 → ii. Obe ramená kríža otoč zvislo. Z dvoch zápaliek možno podľa zadania vytvoriť X alebo II. Iba II je menšie ako IX.
- B-R03 — i → j, gt1 → lt2, gt2 → lt1. Za IV sa pripúšťa iba iné číslo s I a V, teda VI.
- B-L01 — inside → top. Bočná zvislica neuzavrie šesťuholník.
- B-L02 — ru → ld, rd → lu. Zvislé pozície netvoria hrot na konci drieku.
- B-L03 — g → d, h → e, i → f. Každý stred sa zrkadlí podľa x = 400, uhol sa mení na opačný modulo 180°.
