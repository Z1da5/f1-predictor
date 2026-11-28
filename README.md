# F1 Predictor – prototyp (ETE32E, client side)

Statická webová aplikace podle úvodní studie: výběr GP → tip na TOP 3 → uložení do localStorage → vyhodnocení a body.
Bez build kroku, čisté HTML + CSS + JavaScript (ES moduly).

## Spuštění

ES moduly **nefungují přes `file://`**, takže je potřeba lokální server:

- VS Code → rozšíření **Live Server** → pravým na `index.html` → *Open with Live Server*, nebo
- `npx serve .` / `python -m http.server 8000` ve složce projektu.

## Struktura

```
index.html        hlavička, navigace, <main> pro obsah
css/style.css     mobile-first styly, varianta A (karty) i B (seznam)
js/data.js        jezdci, 24 GP, demonstrační výsledky (TOP 3)
js/storage.js     bezpečné čtení a zápis do localStorage, tipy
js/scoring.js     bodování 3/1/0 a validace formuláře
js/ab.js          přidělení varianty A/B, měření času, pokusy
js/app.js         hash router (#/zavody, #/tip/:id, #/moje-tipy, #/pravidla) a vykreslení stránek
```

## A/B test

- Varianta se přidělí náhodně při první návštěvě a uloží se (`f1p_ab_variant`).
- Měření začíná při prvním zobrazení stránky Závody a končí při prvním úspěšném uložení tipu.
  Pak se zobrazí panel s variantou, časem a počtem pokusů a s tlačítkem na formulář.
- Účastník nejdřív vidí zadání úkolu (GP Itálie, Verstappen – Norris – Piastri, viz `TASK` v `js/ab.js`). Čas se měří od tlačítka „Začít úkol“ do uložení tipu na GP Itálie. Otevření jiného GP aplikace zaznamená jako chybnou volbu.
- Po uložení tipu se v aplikaci zobrazí krátké hodnocení (1–5 a poznámka). Po odeslání aplikace sama zapíše variantu, čas, pokusy, zařízení a odpovědi do Google Formu „F1 Predictor – výsledky A/B testu“ (POST na `formResponse`, viz `js/ab.js`).
- Když účastník dotazník nevyplní a odejde, odešle se aspoň měření (varianta, čas, pokusy, zařízení).
- Odpovědi: formulář ve složce IT ClientSide na Disku → záložka Odpovědi → Propojit s Tabulkami.
- Parametry URL pro moderátora:
  - `?variant=A` / `?variant=B` vynutí variantu,
  - `?reset=1` smaže variantu i měření (před dalším účastníkem na stejném zařízení),
  - `?debug=1` zobrazí variantu v patičce.
- Zadání úkolu ukazuje aplikace sama, účastníkům stačí poslat odkaz.

## Co zbývá (Realizace a testování)

- [ ] Nasadit na GitHub Pages (Settings → Pages → branch `main` / root) a odkaz rozeslat účastníkům.
- [ ] Vizuální doladění podle wireframů (barvy, typografie, logo).
- [ ] Ošetření chybových stavů: neplatný závod, selhání localStorage a prázdná historie jsou hotové; projít další.
- [ ] Testy přístupnosti: Lighthouse, WAVE nebo axe, ovládání jen klávesnicí, kontrast, zoom 200 %.
- [ ] Test použitelnosti a A/B test (12–16 lidí), výsledky do tabulky.
- [ ] Dokumentace a prezentace.

### Návrh rozdělení práce

| Kdo | Oblast |
|---|---|
| 1 | Nasazení (GitHub Pages), kostra, data, localStorage |
| 2 | Formulář, validace, chybové hlášky, bodování, Moje tipy |
| 3 | A/B test: Google Form, nábor účastníků, vyhodnocení |
| 4 | Vzhled podle wireframů, responzivita, audit přístupnosti |

## Omezení prototypu

Data jsou demonstrační. Tipy existují jen v daném prohlížeči. U vyhodnocených závodů lze kvůli předvedení bodování tipovat i zpětně (v Server Side verzi se tip před startem uzamkne).
