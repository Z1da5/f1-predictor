# Audit přístupnosti a kvality – F1 Predictor

Datum: 28. 11. 2026 · testovaná verze: prototyp po úpravě podle wireframů

## Lighthouse (Chrome, stránka Závody)

| Kategorie | Mobil | Desktop |
|---|---|---|
| Výkon (Performance) | 100 | 100 |
| Přístupnost (Accessibility) | 100 | 100 |
| Osvědčené postupy (Best Practices) | 96 | 96 |
| SEO | 100 | 100 |

Celé reporty: `lighthouse-mobil.html`, `lighthouse-desktop.html`.

Best Practices 96: v testovacím prostředí se nenačetl webový font Inter (blokovaná síť). Na GitHub Pages se font načítá normálně.

**Opraveno během auditu:**
- Cumulative Layout Shift 0,139 → 0: patička se posouvala, když JavaScript vykreslil obsah. Řešení: `main` má minimální výšku okna.
- Chyba 404 v konzoli (chybějící favicon) → doplněna ikona jako inline SVG.

## axe-core 4 (WCAG 2.0/2.1/2.2 A + AA, best practices)

| Obrazovka | Porušení | Prošlá pravidla |
|---|---|---|
| Závody – varianta A (karty) | 0 | 38 |
| Závody – varianta B (tabulka) | 0 | 38 |
| Tip – chybový stav formuláře | 0 | 43 |
| Tip – uložený tip + výsledek testu | 0 | 45 |
| Moje tipy – desktop | 0 | 39 |
| Moje tipy – mobil | 0 | 41 |
| Pravidla | 0 | 38 |
| Otevřené mobilní menu | 0 | 40 |

## Ovládání pouze klávesnicí

Pořadí tabulátoru: Přeskočit na obsah → logo → Závody → Moje tipy → Pravidla → Vybrat závod (karty v pořadí kol).
Po výběru závodu (Enter) se fokus přesune na nadpis „Tvůj tip — GP …“. Výběr jezdců i uložení tipu jde dokončit bez myši. Mobilní menu se zavírá klávesou Esc a fokus se vrací na tlačítko menu.

## Použitá opatření (vazba na kap. 11 úvodní studie)

- Sémantické HTML: `header`, `nav`, `main`, `footer`, `form`, `table` s `caption` a `scope`, nadpisy v hierarchii.
- Odkaz „Přeskočit na obsah“, viditelný fokus (modrý obrys 3 px).
- Každé pole má `label`. Chyby jsou textem u pole (`aria-describedby`, `aria-invalid`) a v souhrnu s `role="status"`, nejen barvou.
- Aktivní stránka a vybraný závod jsou označené přes `aria-current`. Skrytý text doplňuje název závodu u opakovaných odkazů „Vybrat“.
- Kontrast textu i ovládacích prvků splňuje WCAG AA. Dotykové cíle mají min. 44 × 44 px.
- Respektuje `prefers-reduced-motion`.

## Zbývá otestovat ručně

- [ ] Čtečka obrazovky (VoiceOver na Macu / NVDA na Windows) – projít celý úkol.
- [ ] Zoom 200 % a 400 % (reflow bez vodorovného posouvání).
- [ ] Reálné telefony (iOS Safari, Android Chrome).
