# Návrhy úloh A

V každej kategórii rastie náročnosť od 01 po 03.

| ID | Začiatok a princíp |
|---|---|
| A-N01 | 7 − 2 = 3 → 1 + 2 = 3. Otočením vznikne kríženie. |
| A-N02 | 8 = 3 − 5 → 8 − 3 = 5. Výmena úloh znamienok. |
| A-N03 | 6 + 3 = 3 → 8 − 3 = 5. Zmena operácie aj výsledku. |
| A-R01 | VI + I = V → V + I = VI. Prenos jednotky cez rovnosť. |
| A-R02 | IV − I = V → VI − I = V. Zmena poradia v jednom čísle. |
| A-R03 | II + I = VI → V + I = VI. Dve jednotky vytvoria ramená V. |
| A-L01 | Dva susedné štvorce s jednou nesprávne položenou stranou. |
| A-L02 | Z piatich zápaliek vytvoriť dvojicu rovnostranných trojuholníkov so spoločnou stranou. |
| A-L03 | Deväť zápaliek na dva susedné štvorce a jednu trojuholníkovú strechu. |

## Overené postupy

Šípka označuje jeden presun medzi ID v JSON. Ak sa líšia uhly, pred presunom stlač Otočiť až po požadovaný uhol.

| ID | Ťahy v poradí | Výsledok |
|---|---|---|
| A-N01 | la → cross | 1 + 2 = 3 |
| A-N02 | a1 → b2 alebo a2 → b2 | 8 − 3 = 5, zostane dolná alebo horná čiarka |
| A-N03 | cross → lb, rb → rf | 8 − 3 = 5 |
| A-N03 | cross → lb, mb → mf | 8 − 5 = 3 |
| A-R01 | after → last | V + I = VI |
| A-R01 | after → before | IV + I = V |
| A-R02 | before → after | VI − I = V |
| A-R02 | before → first | V − I = IV |
| A-R03 | i → aL (60°), ii → aR (120°), obe otočenia potvrď na mieste | V + I = VI |
| A-L01 | extra → mid | Dva štvorce so stranou 80, spoločná zvislá strana. |
| A-L02 | left → downL, right → downR | Dva trojuholníky nad a pod úsečkou base. |
| A-L03 | post → mid, alow → aL, blow → aR | Strecha naľavo. |
| A-L03 | post → mid, alow → bL, blow → bR | Strecha napravo. |

Pri čísliciach sú segmenty a až f po obvode od hornej hrany v smere hodinových ručičiek, g je stred. Prefixy l, m, r označujú ľavú, strednú a pravú číslicu. V A-N01 zostáva po presune z číslice 7 iba dvojica b, c. V A-N03 treba použiť zvislé rameno plusu, takže na presun medzi číslicami zostáva jediný ťah.

V rímskych úlohách nesmie zostať prázdny člen. Preto v A-R01 a A-R02 nie je možné odobrať samostatné I uprostred. V A-R03 sa ramená musia stretnúť dole, kríž by znamenal X. V geometrických úlohách spoločnú stranu počítame iba raz. Počty sú 4 + 4 − 1, 3 + 3 − 1 a 7 + 2. Výška rovnostranného trojuholníka je 40√3.
