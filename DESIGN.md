---
name: ITDarts
description: Biurowy system do darta w ITBOOM. Grafit, pomarańczowy akcent, liczby czytelne z trzech metrów, obsługa kciukiem.
colors:
  bg: "#0A0A0B"
  card: "#141416"
  card-2: "#1A1A1D"
  tile: "#1C1C1F"
  raised: "#1F1F23"
  sheet: "#17171A"
  drawer: "#121214"
  toast: "#26262B"
  key: "#232327"
  line: "#2E2E33"
  faint: "#3A3A40"
  off: "#6E6E75"
  off-on-accent: "rgba(17, 17, 17, 0.6)"
  disabled-bg: "#1F1F23"
  disabled-fg: "#8E8E94"
  text: "#F5F5F5"
  soft: "#D4D4D8"
  muted: "#A1A1A6"
  muted-2: "#8E8E94"
  accent: "#F58224"
  accent-ink: "#3A2410"
  ink: "#111111"
  on-accent: "#111111"
  green: "#3CCB7F"
  amber: "#F5B83D"
  amber-bg: "#2A2312"
  red: "#FF5A5F"
  red-soft: "#FF8A8E"
  red-bg: "#2A1A1B"
  green-bg: "#13261C"
  green-band: "#1F4D33"
  p1: "#E0325F"
  p2: "#16B2C9"
  p3: "#F5D63D"
  p4: "#3CCB7F"
  scrim: "rgba(10, 10, 11, 0.8)"
  scrim-solid: "rgba(10, 10, 11, 0.92)"
typography:
  tv-mega:
    fontFamily: "Barlow Condensed, Inter, system-ui, sans-serif"
    fontSize: "400px"
    fontWeight: 700
    lineHeight: 0.8
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  tv-display:
    fontFamily: "Barlow Condensed, Inter, system-ui, sans-serif"
    fontSize: "240px"
    fontWeight: 700
    lineHeight: 0.85
    fontFeature: "tnum"
  tv-xl:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "120px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
  tv-l:
    fontFamily: "Barlow Condensed, Inter, system-ui, sans-serif"
    fontSize: "96px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum"
  tv-score:
    fontFamily: "Barlow Condensed, Inter, system-ui, sans-serif"
    fontSize: "88px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum"
  tv-title:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "64px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  tv-lead:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1.15
  tv-name:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.2
  tv-meta:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.3
  tv-label:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.08em"
  ui-xs:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.3
  ui-sm:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.4
  ui-md:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.5
  ui-lg:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.3
  ui-xl:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1.2
  ui-2xl:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1.2
  ui-num-sm:
    fontFamily: "Barlow Condensed, Inter, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1.05
    fontFeature: "tnum"
  ui-num-md:
    fontFamily: "Barlow Condensed, Inter, system-ui, sans-serif"
    fontSize: "56px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum"
  ui-num-lg:
    fontFamily: "Barlow Condensed, Inter, system-ui, sans-serif"
    fontSize: "72px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum"
rounded:
  pill: "9999px"
  control: "14px"
  segment: "18px"
  option: "10px"
  card: "36px"
  row: "26px"
  tile: "18px"
  sheet: "28px"
  box: "20px"
  key: "16px"
  sm: "12px"
spacing:
  s1: "4px"
  s2: "8px"
  s3: "12px"
  s4: "16px"
  s5: "24px"
  s6: "32px"
  s7: "40px"
  s8: "56px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.ui-md}"
    rounded: "{rounded.control}"
    padding: "0 24px"
    height: "52px"
  button-primary-disabled:
    backgroundColor: "{colors.disabled-bg}"
    textColor: "{colors.disabled-fg}"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    typography: "{typography.ui-md}"
    rounded: "{rounded.control}"
    padding: "0 24px"
    height: "52px"
  button-danger:
    backgroundColor: "{colors.red-bg}"
    textColor: "{colors.red-soft}"
    typography: "{typography.ui-md}"
    rounded: "{rounded.control}"
    padding: "0 24px"
    height: "52px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    height: "52px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    typography: "{typography.ui-sm}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "44px"
  chip-on:
    backgroundColor: "{colors.text}"
    textColor: "{colors.ink}"
  segment:
    backgroundColor: "{colors.card}"
    textColor: "{colors.soft}"
    typography: "{typography.ui-sm}"
    rounded: "{rounded.segment}"
    padding: "4px"
    height: "52px"
  segment-on:
    backgroundColor: "{colors.text}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
  dialog:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.text}"
    rounded: "{rounded.sheet}"
    padding: "28px"
    width: "560px"
  sheet:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.text}"
    rounded: "{rounded.sheet}"
    padding: "20px 16px 20px"
    width: "560px"
  drawer:
    backgroundColor: "{colors.drawer}"
    textColor: "{colors.text}"
    padding: "32px"
    width: "600px"
  toast:
    backgroundColor: "{colors.toast}"
    textColor: "{colors.text}"
    typography: "{typography.ui-md}"
    rounded: "{rounded.box}"
    padding: "12px 16px"
  toast-error:
    backgroundColor: "{colors.red-bg}"
    textColor: "{colors.red-soft}"
  dropdown-list:
    backgroundColor: "{colors.card-2}"
    textColor: "{colors.text}"
    typography: "{typography.ui-md}"
    rounded: "{rounded.control}"
    padding: "6px"
  dart-tile-x01:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    typography: "{typography.tv-l}"
    rounded: "{rounded.row}"
    width: "230px"
    height: "160px"
  dart-tile-hit:
    backgroundColor: "{colors.green}"
    textColor: "{colors.ink}"
    rounded: "{rounded.row}"
  dart-tile-miss:
    backgroundColor: "{colors.red}"
    textColor: "{colors.ink}"
    rounded: "{rounded.row}"
  dart-tile-dead:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.muted}"
    rounded: "{rounded.row}"
  player-row:
    backgroundColor: "{colors.card-2}"
    textColor: "{colors.text}"
    typography: "{typography.tv-name}"
    rounded: "{rounded.row}"
    padding: "24px 28px"
  player-row-active:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: "28px 32px"
  card-ui:
    backgroundColor: "{colors.card}"
    textColor: "{colors.text}"
    rounded: "{rounded.box}"
    padding: "16px"
  empty-state:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    typography: "{typography.ui-md}"
    padding: "40px 24px"
---

# Design System: ITDarts

> Ten plik opisuje system zaimplementowany w `web/src/styles.css`: tokeny z nagłówka są zmiennymi w `:root` (nazwy z myślnikiem przed cyfrą bez myślnika: `card-2` → `--card2`, `muted-2` → `--muted2`; `rounded.*` → `--r-*`, `spacing.sN` → `--sp-N`, `typography.*` → `--fs-*`). Decyzje produktowe: [docs/UI.md](docs/UI.md). Pojęcia: [GLOSSARY.md](GLOSSARY.md).

**Jednostki.** Wartości w pikselach w tym pliku dla **Ekranu wyników** (kiosk: Ekran wyników, Lobby, Summary na TV, nakładki) to piksele makiety 1920×1080. W kodzie zawsze `calc(N * var(--u))`, gdzie `--u = min(100vw / 1920, 100vh / 1080)`. Wartości dla **Pilota** (telefon i laptop jako Pilot), `/stats` i `/effects` to zwykłe piksele CSS. Na dużym ekranie `/stats`, `/effects` i menu rosną jak przy zoomie przeglądarki (od 2026-12-09, `web/src/uiZoom.ts`): skala to `min(szerokość / 1280, wysokość / 800)`, nie mniej niż 100% i nie więcej niż 125%. Telefon i laptop 1280×720 zostają przy 100%, ekran 1536×960 dostaje 120%, a 1920×1200 125%. Strony mają `zoom` na `<html>` (klasa `ui-zoom`), więc jednostki `vw`/`vh` dzieli się tam przez `--z`, a menu na kiosku powiększa `usePopupFit(..., grow)`. Tokeny `tv-*` i `rounded.card/row/tile` są kioskowe, `ui-*` i `rounded.sheet/box/key/sm` są Pilota. Odstępy (`spacing`) są wspólne: te same liczby w px i w `u`.

## Overview

**Creative North Star: "Tablica przy oche"**

Ekran wyników to tablica wyników w pubie: czyta się ją z trzech metrów, w półmroku, w przerwie między rzutami. Pilot to druga strona tej samej tablicy: wąski, ciemny, obsługiwany kciukiem jedną ręką, kiedy w drugiej jest lotka. System ma dwie skale, ale jeden charakter. Czarne tło, szare karty bez obramowań, jedna pomarańcza dla tego, co dzieje się teraz (aktywny gracz, główna akcja), liczby w wąskim Barlow Condensed, które da się odczytać z daleka, i reszta tekstu w Inter.

Gęstość jest niska na Ekranie wyników i średnia na Pilocie. Na Ekranie wyników liczy się to, co widać z oche: wynik 400 px, imię, trzy lotki. Na Pilocie cele dotykowe mają co najmniej 44 px, a przyciski reagują na naciśnięcie. Ruch potwierdza dotyk albo pokazuje pochodzenie elementu. Celebracja należy do Momentów ([docs/EFEKTY.md](docs/EFEKTY.md)).

Odrzucone wprost (z [docs/UI.md](docs/UI.md)): kolory per gracz poza Summary i Compare, emoji zamiast ikon, pełne serca, ruch w liczbach wyniku.

**Key Characteristics:**
- Grafit jako paleta. Ekrany aplikacji używają ciemnego motywu. Katalog komponentów pokazuje Grafit również w jasnym motywie. UI jest po angielsku, z lokalnymi czcionkami.
- Jeden akcent `#F58224`. Czarny (`ink`) tekst na pomarańczowym, nigdy biały.
- Czytelność z daleka wygrywa z estetyką: rozmiar i kontrast przed ozdobą.
- Dotyk przed myszą: stan `:active`, bez `:hover` (poza `(hover: hover) and (pointer: fine)`).
- Głębia z warstw odcieni szarości; cień tylko dla rzeczy, które unoszą się nad treścią.

## Colors

Paleta ITBOOM: prawie czarne tło, karty w odcieniach szarości, pomarańcz jako jedyny akcent i trzy kolory stanów. Wartości są w frontmatterze (normatywne). Tu jest ich rola.

### Primary
- **Pomarańcz ITBOOM** (`accent`): aktywny gracz (wiersz, hero), główna akcja (`button-primary`), główna metryka na `/stats`, #1 w rekordach, suma Tury na karcie Tury, zaznaczony kafelek gry. Poza tym tylko rekord i punkt odniesienia: „read as” w Poprawce, Ekran rekordu, chorągiewka „Best” w 121, „NEW RECORD”. Kontrast na `bg` 7,63:1, na `card` 7,10:1.
- **Atrament** (`ink` = `on-accent`, `#111111`): tekst i ikony na pomarańczowym, zielonym, czerwonym, żółtym i kolorach graczy, oraz tekst na zaznaczonym segmencie i chipie (`text` jako tło). Zastępuje rozproszone `#111` i `#0A0A0B`. Kontrast na `accent` 7,28:1.
- **Pomarańczowy atrament** (`accent-ink`): drugi poziom tekstu na pomarańczowym wierszu (meta, podpisy). 5,63:1 na `accent`.

### Secondary
Brak. System ma jeden akcent z założenia.

### Tertiary (kolory stanów)
- **Zieleń** (`green`): „Ready”, trafienie (kafelek lotki w grach liczonych trafieniami, ikona zaliczenia), wygrana, `kicker` kart wyników.
- **Bursztyn** (`amber`, tło `amber-bg`): takeout, remis w bull-offie, baner informacyjny.
- **Zielone tło** (`green-bg` `#13261C`): tylko pigułka „Checked out” w rogu hero X01 (zielony tekst `green` na `green-bg`). Para dla `amber`/`amber-bg` (pigułka „Needs a double to start”) i `red`/`red-bg`.
- **Zielone pasmo** (`green-band` `#1F4D33`): tylko zakres „in range” na skali Higher or Lower.
- **Czerwień** (`red`, `red-soft` na tekst, tło `red-bg`): bust, pudło w grach liczonych trafieniami, życia (serca), restart, błędy. `red-soft` zawsze na `red-bg`, `red` na `card` i `bg` (6,03:1).

### Kolory graczy (tylko Summary i Compare)
- **Różowy** (`p1`), **turkusowy** (`p2`), **żółty** (`p3`, decyzja D2, zamiast pomarańczowego `#F0A020`, który zlewał się z akcentem), **zielony** (`p4`). Według miejsca w meczu albo w porównaniu, dalej od nowa. Profil gracza ich nie zapisuje. Tekst na nich to `ink`. Źródło prawdy to CSS (`--p1…--p4`), `Compare.tsx` czyta je stąd.

### Neutral
- **Tło** (`bg`) i warstwy: `card` (karty, hero, lista), `card-2` (wiersz listy, Cricket), `tile` (kafelki statystyk), `raised` (przycisk drugorzędny, kafelek lotki, dymek), `sheet` (dialog, sheet, karta nakładki), `drawer` (panel tarczy, pełnoekranowy test), `toast`, `key` (klawisz Poprawki). Każda następna warstwa jest jaśniejsza o jeden mały krok: rozróżnia głębię bez obramowania.
- **Tekst:** `text` (główny, 18,15:1 na `bg`), `soft` (drugi poziom, 12,45:1 na `card`), `muted` (cichy, 7,15:1 na `card`), `muted-2` (najcichszy, 5,65:1 na `card`).
- **Linie:** `line` (obrys pola, separator, pusty slot), `faint` (tylko dekoracja: ikona w tle kafelka gry, uchwyt sheeta). `line` i `faint` nie niosą informacji i mają < 3:1.
- **Stany wyłączone:** `off` (`#6E6E75`) i `off-on-accent` (`rgba(17,17,17,.6)`). Nowe, bo dotychczasowe `#2E2E33`, `#3A3A40` i `rgba(17,17,17,.22/.3)` miały 1,3–1,8:1. Użycie: niewygrany leg (kropka), stracone serce, wycofany gracz (ikona i tekst), puste miejsce na lotkę, powód blokady „Start match”. Kontrast `off` na `card` 3,64:1, na `card-2` 3,43:1, na `raised` 3,25:1, na `bg` 3,91:1. `off-on-accent` na `accent` 3,45:1.
- **Przycisk nieaktywny:** `disabled-bg` + `disabled-fg` (5,04:1) zamiast `opacity: .45` (dawało 2,3:1 na głównym). `disabled-fg` jest tekstem, więc musi mieć 4,5:1.
- **Nakładki:** `scrim` (`rgba(10,10,11,.8)`) pod dialogiem, sheetem, drawerem i kartą Tury; `scrim-solid` (`.92`) tylko pod QR.

### Named Rules
**The One Voice Rule.** Pomarańcz oznacza „teraz” i „główne”. Jeśli na jednym ekranie jest go więcej niż aktywny gracz, jedna główna akcja i najwyżej jedna liczba, coś jest źle. Dlatego kafelki lotek w X01 są neutralne (D1), a dane na `/stats` w `soft` (D3).

**The Ink-On-Orange Rule.** Na pomarańczowym tle zawsze `ink` (7,28:1). Biały ma za słaby kontrast (2,4:1).

**The Off Floor Rule.** Nic, co niesie stan (wygrany/niewygrany, życie, wycofany), nie schodzi poniżej 3:1. Tylko dekoracja (`line`, `faint`) może.

## Typography

**Display / liczby:** Barlow Condensed (z fallbackiem Inter, system-ui), `font-variant-numeric: tabular-nums`, waga 700.
**Body / UI:** Inter (z fallbackiem system-ui). Obie czcionki dołączone lokalnie.

**Character:** Wąskie, ciężkie cyfry dają największy możliwy wynik w danym miejscu. Inter niesie imiona i opisy: neutralny, czytelny przy małych rozmiarach i w wielu wagach.

Dwie drabinki, bo dwie odległości czytania. Nie mieszaj ich: Ekran wyników używa `tv-*`, Pilot i `/stats` używają `ui-*`.

### Hierarchy: Ekran wyników (kiosk, `u`)
- **tv-mega** (700, 400, 0.8): wynik w hero X01 i minigierkach. Tylko ta liczba. Moment „180” (760) jest poza systemem.
- **tv-display** (700, 240, 0.85): suma na karcie Tury, pin w Higher or Lower (dziś 220).
- **tv-xl** (800, 120, 1): zwycięzca na kartach wyników, BUST w hero, werdykt.
- **tv-l** (700, 96, 1): kafelki lotek, liczby w kartach wyników i „this turn”.
- **tv-score** (700, 88 / 72 compact, 1): wynik w wierszu listy.
- **tv-title** (700, 64, 1.1): imię w hero (dziś 48: za małe z 3–4 m), ścieżka checkoutu.
- **tv-lead** (700, 40): „who” na karcie Tury, podpis pod liczbą, wartości w kafelkach wizyt.
- **tv-name** (700, 30 / 26 compact): imię w wierszu listy, kicker kart.
- **tv-meta** (600, 24): meta wiersza, „Pull the darts”, podpisy.
- **tv-label** (700, 18, 0.08em, wersaliki): etykiety `caps`. **Minimum na kiosku.**

**Wyjątki lokalne wariantu D** (Ekran wyników, prototyp `proto/x01-variants.html?v=D`; świadomie poza drabinką, wpisane w regułach CSS, nie jako tokeny):
- imię w wierszu listy **36u** (do 4 graczy; kompaktowo 26u), meta wiersza **26u**;
- etykieta „CHECKOUT”/„SETUP”/„THIS TURN” w prawej połowie hero **26u**;
- suma Tury „THIS TURN” w prawej połowie hero **220u** (`accent`, szara przy 0; w 121 obok drabinki 160u), trasa 3-lotkowa 60u;
- pigułka statusu w rogu hero **32u** (800, wysokość 60u);
- numer miejsca w nagłówku kolumny Cricketa od 5 graczy **44u** (inicjały 24u, legenda numer → imię 34u/40u).

**Minimum tekstu na kiosku:** `max(16px, calc(18 * var(--u)))`. Przy 1280×720 `u` = 0,667 i 18u to 12 px, więc podłoga 16 px ratuje czytelność. Nic na Ekranie wyników nie jest mniejsze, także podpisy 11–16u z dzisiejszego kodu.

### Hierarchy: Pilot i `/stats` (px)
Wybrana drabinka: 12 / 14 / 16 / 20 / 24 / 28 plus liczby 40 / 56 / 72. Powód: 14 (23 użycia) i 16 (15) to dziś najczęstsze rozmiary tekstu, a 13 (23) i 15 (22) różnią się od nich o 1 px, więc scalają się bez widocznej zmiany. Krok 2 px poniżej 20 daje rytm, który da się zapamiętać.
- **ui-xs** (600, 12): daty, `caps` w kaflach, podpisy kolumn. Najmniejszy tekst w całym systemie na Pilocie.
- **ui-sm** (600, 14): podpisy, meta, tekst chipa i segmentu, `vs-note`. (Scala 13 i 14.)
- **ui-md** (600, 16): treść, etykiety opcji, toasty, przyciski, pola. (Scala 15, 16, 17.)
- **ui-lg** (700, 20): imiona, tytuły kafelków, delta główna. (Scala 18, 20, 22.)
- **ui-xl** (800, 24): tytuły ekranów i dialogów.
- **ui-2xl** (800, 28): tytuł profilu gracza, `center-msg`.
- **ui-num-sm / md / lg** (700, 40 / 56 / 72): liczby kafli statystyk, główna metryka, wynik aktywnego gracza na telefonie. (Scala 36→40, 44→40, 48→56, 64→56.)

### Named Rules
**The Three Metres Rule.** Z trzech metrów czyta się to, co ma ≥ 24u (30u dla imion). Tekst `tv-label` jest do podpisania, nie do czytania.

**The Numbers Are Barlow Rule.** Każda liczba o znaczeniu (wynik, średnia, delta, mm) to `Barlow Condensed` z `tabular-nums`. Imię i opis to Inter.

## Layout

**Ekran wyników** (`.big`, wypełnia okno, bez przewijania): nagłówek 80u, pod nim `board-main` w dwóch kolumnach: hero aktywnego gracza (reszta szerokości) i prawa kolumna **stałe 620u**, w każdej grze i przy 2–8 graczach. Wyjątki: siatka Cricketa (860u) i lobby (640u). Marginesy zewnętrzne 40u, odstęp między kolumnami 24u. Ostatni wiersz prawej kolumny to przyciski Pilota (`z-actions`), nad nakładkami. Wiersze listy są pełnowymiarowe do 4 graczy, kompaktowe od 5.

**Pilot** (jedna kolumna, `max-width: 560px`, wyśrodkowana): nagłówek 64 px, treść z marginesem 16 px i odstępem 16 px, przypięty na dole wiersz akcji (`p-actions`) z gradientem krycia, który kończy się nad treścią. **Laptop jako Pilot** od 1100 px: Setup w trzech kolumnach (gry, opcje, gracze) bez przewijania, od 1280×720.

**`/stats`, Players, Compare:** profil i Compare w kolumnie do 1100 px z marginesami 16 px. Lista Players (`/stats`) zajmuje całą szerokość ekranu z marginesami 16–48 px (2,5 vw), a boczna kolumna (This month, rekordy) ma 340–440 px (24 vw), żeby na laptopie nie zostawały puste pasy po bokach.

**Summary:** na TV (`wide`) dwie kolumny (porównanie i heatmapa) w `tv-*` i `u`, bez przewijania strony; na telefonie jedna kolumna z przypiętymi przyciskami.

### Odstępy
Skala 4 / 8 / 12 / 16 / 24 / 32 / 40 / 56 (`spacing.s1…s8`), w px i w `u`. Wartości 6, 10, 14, 18, 20, 28 zaokrąglamy do najbliższej. `s8` (56) tylko dla dużych kart kiosku (padding hero, karty wyników).

### Cele dotykowe
Minimum **44 × 44 px** na wszystkim, co się stuka, także na kiosku przy 1280×720: `max(44px, calc(N * var(--u)))`. Dotyczy m.in. przycisków Pilota w prawej kolumnie (64u), ikon w nagłówku (48u), `bo-picks` (56u). Chip, segment, przycisk wielokrotności i krok steppera mają wysokość 44 px (dziś 36–40). Mała widoczna ikona (np. „i” 24 px) dostaje obszar 44 px przez `::after`.

### Responsywność (punkty)
- **< 560 px:** dialog `one-row` układa akcje w kolumnę; Summary jedna kolumna.
- **< 600 px:** `/stats` zagęszcza kolumny tabeli double i checkoutów.
- **≥ 1100 px:** Setup w trzech kolumnach. **< 1100 px:** kompaktowe kafelki gier bez opisu, 3 kolumny, ~64 px wysokości (D4).
- Przy 1280×720 kiosk skaluje się `u`, a podłogi (`16px`, `44px`) trzymają minimum.

## Elevation & Depth

System jest **płaski i warstwowy**. Głębię robi jaśniejszy odcień szarości (`bg` → `card` → `card-2`/`tile` → `raised`), nie obramowanie ani cień. Karta nie ma ramki. Cień mają tylko rzeczy, które unoszą się nad treścią i mogą zasłonić inny element.

### Shadow Vocabulary
- **shadow-float** (`box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5)`): toast, lista Dropdown, dymek informacji. Jeden cień uniesienia zamiast czterech (dziś 0.4, 0.5 i `0 12px 32px #000a`).
- **shadow-tag** (`box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5)`): plakietki na heatmapie (imię przy linii, uchwyt).
- **Obrys stanu** (`box-shadow: inset 0 0 0 2px var(--accent)` i `0 0 0 Nu …`): oznacza stan (aktywny słupek Cricketa, bieżący szczebel drabinki, błysk kafelka), nie głębię. Zostaje poza tokenem uniesienia.

### Scrim
- **scrim** (`rgba(10, 10, 11, 0.8)`): pod dialogiem, sheetem, drawerem, kartą Tury i nakładką wyniku. Jeden token zamiast 0,6 / 0,8 / 0,92.
- **scrim-solid** (`rgba(10, 10, 11, 0.92)`): tylko QR, gdzie nic spod spodu nie ma być czytane.

### Warstwy (`z-index`)
Nazwane, w kolejności od dołu. Wartości są dzisiejsze: system nadaje nazwy, nie zmienia kolejności.

| Warstwa | Wartość | Co |
|---|---|---|
| `z-row` | 1 | wiersz przeciągany w Setup, sticky nagłówek edytora |
| `z-overlay` | 20 | karta Tury i nakładki wyniku na Ekranie wyników; lista Dropdown |
| `z-actions` | 30 | wiersz przycisków Pilota (nad nakładką, klikalny); dymek informacji |
| `z-editor` | 35 | edytor reguł `/effects`, **pod** scrimem (świadomy wyjątek: Discard changes przyciemnia edytor) |
| `z-fx` | 40 | warstwa Momentów (nad kartą Tury) |
| `z-scrim` | 40 | scrim (równy `z-fx`, jak dziś; kolejność rozstrzyga DOM) |
| `z-qr` | 45 | nakładka QR |
| `z-modal` | 50 | dialog, sheet, drawer, wide-fix, pełnoekranowy test tarczy |
| `z-screen` | 60 | How to play na telefonie |
| `z-toast` | 70 | toasty |
| `z-banner` | 80 | baner „Lost connection” (dziś inline) |

### Named Rules
**The Flat-By-Default Rule.** Powierzchnie są płaskie. Cień dostaje element, który może zasłonić treść, i tylko `shadow-float` albo `shadow-tag`.

**The Layer Order Rule.** Wiersz przycisków Pilota (`z-actions`) leży nad nakładką (`z-overlay`), a Moment (`z-fx`) nad kartą Tury. Nie zmieniaj tej kolejności przy nowych warstwach.

## Shapes

**Soft** nadaje przyciskom, polom, chipom i statusom tarczy promień 14 px. Ramka segmentów ma 18 px, zaznaczenie 14 px, a pozycje listy wyboru 10 px. Przełączniki i kropki używają `pill`. Karty i wiersze mają własne promienie.

### Promienie
- **Ekran wyników (`u`):** `card` 36 (hero, lista, karty prawej kolumny, nakładki; dziś 36/40), `row` 26 (wiersz listy, kafelek lotki; dziś 28/26), `tile` 18 (kafelki statystyk, wizyt, komórki Cricketa; dziś 14/18/20/24).
- **Pilot (px):** `sheet` 28 (dialog, sheet, wide-fix), `box` 20 (karty, kafelek gry, wiersz gracza, lotka; dziś 18/20/22/24), `key` 16 (pole, klawisz, wiersz listy, dropdown; dziś 14/16), `sm` 12 (dymek, plakietka). Wiersze tabel i `cmp-val` 10 → `sm` 12.
- **Pigułka** `9999px`: przełączniki, kropki i paski postępu.

### Reguła zagnieżdżenia
Element zagnieżdżony ma promień **o jeden stopień mniejszy** od rodzica: `sheet` 28 → `box` 20 → `key` 16 → `sm` 12; `card` 36 → `row` 26 → `tile` 18. Wyjątek: pigułka może stać w dowolnym rodzicu. Dzięki temu odstęp od krawędzi rodzica wygląda równo na rogach.

### Ikony i obrys
Ikony liniowe, siatka 24, kreska 2 w kolorze tekstu (jedna na grę w `GameIcon.tsx`). Bez emoji. Puste miejsce na lotkę to obrys przerywany (`dashed`) w `line`. Serca to konturowe SVG (czerwone żywe, `off` stracone), nigdy pełne.

## Components

Katalog deweloperski jest dostępny pod `/components.html` w Vite (`npx vite --open /components.html`). Ma zakładki, a wybrana zakładka jest w adresie (`#match`):

- **Basics:** przyciski, pola, statusy tarczy, dialog, toasty, awatary, kropki legów i ikony gier.
- **Darts:** kafelki lotek i okno dodawania lub poprawki lotki.
- **Board:** tarcza w pełnych kolorach w hero gier z tarczą (na stanach gier), pod Test board i pod Heatmap.
- **Match:** hero X01, wiersze graczy, Karta Tury, wiersz akcji, pigułki rekordów i serca.
- **Game end:** karta wyniku, pasek nowego rekordu i Ekran rekordu.
- **Records:** kafelki rekordów i okno rekordów.
- **New match:** kroki, kafelki gier i graczy, „Who throws first” i stepper.
- **Stats:** liczby z trendem, kafelki statystyk, wykres, Compare i pusty stan.
- **Popups:** to, co otwiera się nad ekranami: bull-off (TV i Pilot), Record attempt, menu w czterech wariantach, End match z tekstami Random Checkouts, Catch 40 i Bob's 27, Close the app, Report a bug, usuwanie gracza, How to play (TV i Pilot), panel tarczy (popup na TV, ekran na Pilocie, Test board), paski, ekran ładowania i toasty aplikacji. To prawdziwe komponenty (`Menu`, `EndMatchDialog`, `CloseAppDialog` i `BugDialog` z `App.tsx`, `AttemptDialog` z `Lobby.tsx`) na stanach z nagrania. Komendy pokazują toast „Sends …”; Close w How to play i przełącznik Test board działają jak w aplikacji. Paski, ekran ładowania i toasty to kopie znaczników z ekranów, więc przy zmianie tekstu trzeba poprawić też katalog.
- **Screens:** całe ekrany: aplikacja (`App.tsx`) w ramce 1920×1080 obok ramki telefonu 390×844, na stanach z prawdziwych meczów (lobby, X01 dla 2 i 5 graczy, koniec legu i meczu, Podsumowanie, bull-off w pięciu chwilach, Ekran rekordu, ATC, Cricket, 121, Catch 40, Shanghai). Ramka to strona `?screen=<id>&theme=<motyw>`, więc „Open full size” otwiera ekran w rozmiarze okna. Stuknięcia nie zmieniają stanu, tylko mówią, jaką komendę by wysłały; ekrany Pilota bez serwera (Nowy mecz) są dostępne przez klikanie. Stany robi `npm run catalog:screens`: rozgrywa mecze na prawdziwym hubie z tymczasową bazą i zapisuje `web/src/catalog/screens/states.ts`. Gdy zmieni się `ClientState` albo widok gry, typecheck pokaże niezgodny stan i trzeba uruchomić skrypt ponownie.

Elementy Ekranu wyników pokazuje w zmniejszonej skali `u`. Popupy otwierają się przyciskami. Pliki zakładek są w `web/src/catalog/`, a komponenty w `web/src/components/`: kontrolki w `controls.tsx` i `primitives.tsx`, hero w `GameHero.tsx`, rekordy w grze w `RecordPills.tsx`, części Nowego meczu w `SetupParts.tsx`.

Jasny Grafit korzysta z tła `#F3F4F6`, kart `#FFFFFF` i tekstu `#17171B`. Pomarańcz przycisków ma w obu motywach `#F58224` i tekst `#111111`. Pomarańczowy tekst, obrys przycisku głównego i obrys fokusu w jasnej wersji używają jednego odcienia `#DD6400` (od 2026-12-01, wcześniej brązowawy `#9C4100` i osobny `#E56800` na karcie Tury). Ma 3,6:1 na białym i 3,2:1 na najjaśniejszej szarości. To wystarcza dla dużego i pogrubionego tekstu (liczby, imiona, kickery Ekranu wyników). Drobne pomarańczowe etykiety (kicker Ekranu rekordu na telefonie, „Read as” w Poprawce, etykieta „Best”) mają w jasnym motywie mniej niż 4,5:1 i czekają na decyzję przy przebudowie ekranów. Wartości są w `web/src/theme.css`.

Wartości liczbowe są w frontmatterze (`components`), tu jest charakter i zachowanie. **Tory interakcji:** na dotyku jest tylko `:active` (press), `:hover` tylko w `@media (hover: hover) and (pointer: fine)`; `:focus-visible` to obrys 2 px `accent` z odsunięciem 2 px.

### Buttons
Zaokrąglony prostokąt, 14 px promienia, 52 px wysokości i 24 px poziomego odstępu. Na kiosku przycisk ma co najmniej 44 px wysokości.
- **Primary** (`button-primary`): `accent` + `ink`, waga 800. Jeden na ekran. „Next player”, „Start match”, „Takeout done”.
- **Secondary** (`button-secondary`, domyślny `.btn`): `raised` + `text`.
- **Danger** (`button-danger`): `red-bg` + `red-soft`, waga 700. „Remove from match”, restart, discard.
- **Ghost:** obrys 1 px `line`, bez tła.
- **Disabled** (`button-primary-disabled`): `disabled-bg` + `disabled-fg`, bez `opacity`. Powód blokady stoi obok jako tekst w `muted` (≥ 4,5:1).
- **Press:** `:active` → `scale(0.97)` w `--dur-press`; większe powierzchnie (kafelek gry, karta gracza, wiersz listy) `scale(0.98)`. Wiersze graczy na Ekranie wyników (stuknięcie → Wycofanie): `opacity: 0.8`, bez skali. Przycisk wyłączony nie reaguje.

### Chips / segmenty
- **Chip** (`chip`, `chip-on`) ma 44 px wysokości, promień 14 px i obrys `line`. Zaznaczenie używa tła `text` i tekstu `ink`. Pomarańcz oznacza opcję zaznaczoną i aktywną w kontekście akcji.
- **Segment** (`SegmentedControl`). Opcja ma co najmniej 44 px wysokości. Kliknięcie i stuknięcie przesuwają zaznaczenie wraz z kontrastowym tekstem. Klawiatura zmienia zaznaczenie od razu.
- **Switch:** 48×28, gałka przesuwana `transform`, tor `accent` gdy włączony; wyłączony `line`.

### Cards / wiersze
- **Karta** (`card`): `card`, `rounded.card` 36u, padding 28u/32u, bez obramowania i cienia. Wersja Pilota (`card-ui`): `rounded.box`.
- **Wiersz gracza** (`PlayerRow`): osobny kafelek na tle `card`, `rounded.row`, imię `tv-name`, wynik `tv-score`. Pilot ma układ z wartościami w px. **Aktywny**: `accent` + `on-accent`, meta w `accent-ink`, kropki legów `off-on-accent` (niewygrany) i `ink` (wygrany). Zmiana kolejki zachowuje rozmiary wiersza i tekstu. Tło i kolor tekstu zmieniają się od razu. Wycofany ma tekst w `muted2` i kropki w `off`. U Pilota wiersz otwierający Wycofanie jest natywnym przyciskiem.
- **Wiersz kompaktowy** od 5 graczy: ten sam komponent, padding 14u/24u, `tv-name` 26, wynik 72.

### Kafelek lotki
`DartTile` jest wspólny dla Pilota i Ekranu wyników. Ekran wyników pokazuje pole nad wartością (T20 / 60) w kafelku 230u × 160u o promieniu `rounded.row`. Dolna wartość ma rozmiar 28u, także na Karcie Tury. Pilot pokazuje wartość nad polem (60 / T20).
- **X01** (`dart-tile-x01`, D1): `raised` + `text`. Pomarańcz ma tylko suma Tury obok kafelków.
- **Minigierki liczone trafieniami** (ATC, Full Board, Cricket, Killer): zielony kafelek trafienia i czerwony kafelek pudła, oba z tekstem `ink`. Jasny Grafit używa tu teł `#22B46C` i `#F94755`.
- **Pozostałe minigierki** (121, Higher or Lower): kafelek bez wyniku to `dart-tile-dead` (`raised` + `muted`). Kafelek z wynikiem zostaje taki jak dziś (decyzja do potwierdzenia przy tickecie Ekranu wyników).
- **Pusty:** obrys przerywany `line`, bez wypełnienia. Pierwsze wolne pole, które Pilot może uzupełnić, pokazuje „+ Add” na Ekranie wyników albo „+ Add dart” na telefonie. W katalogu „Manual entry” otwiera tę samą klawiaturę. Poprawka z Pilota: zielony pierścień 1,6 s (Moment `flash`), poza zakresem.
- Brak animacji wejścia w Turze (setki razy dziennie, w tym samym miejscu co Moment).

### Dialog
W całej aplikacji popupy, dolne arkusze, wysuwane panele i otwarte listy dopasowują się do dostępnego miejsca przez proporcjonalne skalowanie powierzchni razem z jej treścią i akcjami. W popupach nie ma wewnętrznego przewijania.

Wyśrodkowany, `sheet` + `rounded.sheet` 28, padding 28, szerokość `min(560px, 100vw − 32px)` (`one-row`: 680). Tytuł `ui-xl`, tekst `soft`, akcje po prawej (na wąskim ekranie w kolumnie). Pod `scrim`. Wejście: opacity + `scale(.96)` w `--dur-base`; Esc zamyka, fokus uwięziony w oknie i wraca do wywołującego. Tytuł i imię nie powtarzają tej samej treści.

### Dodawanie i Poprawka lotki
Przycisk zamknięcia w prawym górnym rogu ma pole 44 × 44 px i ikonę 24 px przed skalowaniem. Przycisk, kliknięcie tła i Esc zamykają okno bez zapisu.

Na telefonie dolny arkusz `sheet` ma promień 28 px u góry i szerokość do 560 px. Tab „Board” przełącza klawiaturę na tarczę. Na dużym ekranie `wide-fix` to wyśrodkowane okno do 1080 px z klawiaturą po lewej i tarczą po prawej. Nie ma nagłówka: tarcza zajmuje całą wysokość okna, a przycisk zamknięcia stoi w jej prawym górnym rogu. Tytuł zostaje dla czytników ekranu. Wejścia używają `--dur-sheet` z `--ease-drawer` na telefonie oraz opacity i `scale(.98)` w `--dur-base` na dużym ekranie.

Zakładki i mnożnik używają zaznaczenia z „Match format”. Gdy kliknięcie zmienia wysokość okna, przejście trwa 200 ms i można je odwrócić kolejnym stuknięciem. Przełączenie klawiaturą jest natychmiastowe. Wspólny klawisz „Miss” na dole ma 94 px wysokości, tło `red-bg` i tekst `red-soft`.

„Nearby” przedstawia dziewięć pól jako wycinek tarczy z osobnymi kafelkami 25 i Bull. Kafelki oraz wycinek korzystają z palety tarczy do wpisywania i czarnego obrysu o grubości 2 px. Klawiatura „All numbers” używa wyglądu zwykłych klawiszy.

Tarcza do wpisywania ma grafitową obręcz, jasne i ciemne pola oraz czarnego pająka w obu motywach. Jej geometria powiększa double, triple i bulle, a wewnętrzny singiel ma większe pole do stuknięcia niż triple. Poprawiane pole ma pomarańczowy obrys i zaokrąglone zaznaczenie numeru.

### Drawer (Panel tarczy)
Od prawej krawędzi, `drawer`, 600 px, padding 32. Wejście `translateX(100%)` w `--dur-sheet` z `--ease-drawer`, scrim z fade.

### Toast
`toast`, `rounded.box`, padding 12/16, `ui-md`, `shadow-float`. Błąd: `red-bg` + `red-soft`. **Na Ekranie wyników** (`.big`) stoi pod nagłówkiem przy lewej krawędzi (nad hero), w `u`, nie wchodzi na prawą kolumnę i wiersz przycisków. **Gdzie indziej** na dole pośrodku. Wchodzi od swojej krawędzi (`translateY(±8px)`) w `--dur-base`, wychodzi samym opacity w `--dur-exit`. Akcja w toaście ma 44 px.

### Dropdown
Przycisk i lista mają promień 14 px, a pozycje listy 10 px. Wartość jest w `Barlow` wersalikami, po lewej stoi znacznik koloru, a strzałka obraca się o 180°. Pozycje mają co najmniej 44 px wysokości przed skalowaniem. Listę obsługują strzałki, Enter i Esc. Jeśli poniżej brakuje miejsca, lista może otworzyć się nad przyciskiem. Wejście używa `scale(.97)` od krawędzi sąsiadującej z przyciskiem.

### Pola
Wysokość 52 px, poziomy odstęp 16 px, promień 14 px i obrys `line`. Fokus używa `focus`, a tekst zastępczy `muted-2`.

### Hero X01
`X01Hero` (w `GameHero.tsx`) to pomarańczowa pionowa belka przy imieniu (gracz, który rzuca, jak jego wiersz na liście; od 2026-12-02 zamiast trójkąta, także w hero minigierek), imię z kropkami legów, wynik `tv-mega`, po prawej „This turn” z trasą checkoutu albo BUST i trzy kafelki lotek. Pigułka w rogu mówi „Checked out” albo „Needs a double to start”. Te same pliki trzymają `TurnPanel`, `RouteHint` i `Hearts` dla minigierek.

### Rekordy w grze
`RecordPills` to pigułki w rogu karty tarczy: Best nad PB (Co-op: Team), jedna scalona, gdy gracz trzyma rekord, szare i przekreślone poza zasięgiem. Stuknięcie otwiera `RecordsModal`: rekord biura, PB (albo PB każdego gracza meczu) i top 5 biura z zaznaczonym wierszem gracza. Okno ma promień Soft 28 px, obrys i `shadow-float`, jak karta wyniku.

### Nowy mecz
`Steps`, `GameTile`, `PlayerTile`, `ThrowFirst` i `StepperRow` są w `SetupParts.tsx`. Stepper ma promień Soft: ramka 18 px, przyciski 14 px, a przycisk na końcu zakresu jest wyłączony. Gość ma podpis „Guest” pod imieniem, więc długie imię nie traci szerokości. Kroki to same nazwy (bez wybranej gry i graczy obok): bieżący ma pomarańczowe kółko z numerem, zrobione zielone kółko z grubym checkiem (`Icon.check`, kreska 3,5), a następne szare. Ten sam check ma wybrany kafelek gracza. Zaznaczenie białym tłem (kafelek gracza, „Who throws first”) ma w jasnym motywie ciemne tło i jasny tekst (`--on-text`).

### EmptyState (nowy)
Dla pustych danych (`/stats` bez meczów, brak rekordów, brak ostatniego meczu w Lobby, gracz bez meczów). Wyśrodkowany: tytuł `ui-lg` w `text`, jedno zdanie `ui-md` w `muted`, **jedna** akcja (np. „New match”), padding 40/24, bez ramki i bez ilustracji. Nie pokazuje braku danych jako zera.

### Nakładki Ekranu wyników
Karta Tury ma powierzchnię `sheet` i promień Soft 28 px. Imię, wynik lub werdykt i trzy kafelki lotek stoją jeden pod drugim na środku karty. Suma punktów, liczba marków i liczba trafień są pomarańczowe, a „Bust” jest czerwony. U dołu pojawia się bursztynowy komunikat o wyjęciu lotek. Jasny Grafit używa na karcie własnych odcieni wyniku, „Bust” i „Removing darts”. Karta skaluje się do dostępnego miejsca. Wejście i wyjście używają opacity i skali 98%, odpowiednio przez 200 ms i 150 ms. Karta zamyka się po wyjęciu lotek lub kliknięciu w przyciemnienie. Wiersz przycisków leży nad przyciemnieniem.

**Karta wyniku** (`ResultCard`) obsługuje koniec legu, koniec meczu i Ekran rekordu na Ekranie wyników i na Pilocie. Na Ekranie wyników wygląda jak karta Tury: `sheet`, promień Soft 28 px, obrys `line`, `shadow-float`, skalowanie do dostępnego miejsca i to samo wejście i wyjście. Kicker wygranej jest zielony, kicker Ekranu rekordu pomarańczowy (`accent-text`). Imię zwycięzcy jest pomarańczowe w obu układach. Gdy na dole jest przycisk, dolny odstęp karty ma 40u zamiast 64u. Pod imieniem stoją kafelki `result-grid` i przycisk Pilota. Nowy rekord to pomarańczowy pasek z pucharem przez całą górę karty (`RecordBanner`, tekst `ink`, podpis `accent-ink`). Ekran rekordu ma zamiast imienia podium biura (`RecordPodium`: stopnie 2–1–3 na `raised`, rekord w pomarańczu, gracz tego meczu z obrysem `accent`) i pigułki PB tylko graczy spoza podium. Na Pilocie ta sama treść stoi w karcie `box` z kafelkami w px.

**Akcje gry** (`GameActions`) to ostatni wiersz Pilota w meczu: Undo, opcjonalny środkowy przycisk (Reroll numbers, End match, Finish) i główna akcja. Na Ekranie wyników środkowy przycisk ma własny wiersz nad Undo i główną akcją, na telefonie wszystkie trzy stoją w jednym wierszu. Jeden przycisk zajmuje całą szerokość.

**Kafelek rekordu** (`RecordTile`) pokazuje rekord biura wariantu minigierki. Na kiosku ma liczbę w `accent-text`, jednostkę, imię i pościg (2. i 3. miejsce), a na telefonie liczbę, imię i datę. Brak rekordów to kafelek z obrysem przerywanym (`NoRecords`).

### Ruch
Pełne tokeny: sidecar `.impeccable/design.json` → `extensions.motion`, a tu zasady.

| token | wartość | do czego |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | wejścia, press, zmiany stanu |
| `--ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | przesunięcie zaznaczenia w `SegmentedControl` |
| `--ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | sheet i drawer od krawędzi |
| `--dur-press` | 120 ms | `:active` |
| `--dur-fast` | 150 ms | zakładki, segmenty, chipy, switch, strzałki, dropdown, dymek, wiersz listy |
| `--dur-base` | 200 ms | dialog, scrim, toast, przejście ekranu (crossfade) |
| `--dur-sheet` | 250 ms | FixSheet na telefonie, Panel tarczy |
| `--dur-exit` | 150 ms | każde wyjście (krócej niż wejście) |

Mapowanie klas interakcji:

| klasa interakcji | właściwości | czas | krzywa |
|---|---|---|---|
| press | `transform: scale(.97/.98)`; wiersze graczy `opacity: .8` | `--dur-press` | `--ease-out` |
| zaznaczenie w `SegmentedControl` | `clip-path` tła i kontrastowego tekstu | `--dur-base` | `--ease-in-out` |
| zaznaczenie: zakładka, chip, switch | `opacity` warstwy tła lub `transform` gałki | `--dur-fast` | `--ease-out` |
| strzałka rozwinięcia | `transform: rotate` | `--dur-fast` | `--ease-out` |
| popover, dropdown, dymek | `opacity` + `scale(.97)` / `translateY(-4px)` | `--dur-fast` | `--ease-out` |
| wejście wiersza listy (Setup) | `opacity` + `translateY(-4px)` | `--dur-fast` | `--ease-out` |
| dialog, menu | `opacity` + `scale(.96)` (menu `--dur-fast`) | `--dur-base` | `--ease-out` |
| scrim, nakładka pełnoekranowa, przejście ekranu | `opacity` | `--dur-base` | `--ease-out` |
| toast | `opacity` + `translateY(±8px)` | `--dur-base` | `--ease-out` |
| sheet, drawer | `translateY(100%)` / `translateX(100%)` | `--dur-sheet` | `--ease-drawer` |
| wyjście czegokolwiek | jak wejście, krócej lub samo `opacity` | `--dur-exit` | `--ease-out` |

**Czego nie animujemy:** liczb wyniku (wynik, średnie, `this turn`), kafelków lotek w Turze, wejścia karty Tury, zmiany aktywnego gracza, hoverów, stagger list w Stats/Players/Summary, rozwijania grup (animacja wysokości), banerów ostrzegawczych („Lost connection”, obrót tarczy), zmiany Okna na `/stats`. Dialogi centrowane przez `transform: translate(-50%,-50%)` animujemy właściwością `scale`, nie `transform` (inaczej zgubią środek).

**Przejścia ekranów:** krótki crossfade ~200 ms wszędzie (decyzja użytkownika): WAAPI `opacity` na `#root` przy zmianie ekranu; `@view-transition` dla przejść między dokumentami (`/stats`, `/effects`).

**Ustawienie systemowe.** Animacje ITDarts, w tym Momenty i katalog komponentów, działają także przy `prefers-reduced-motion: reduce`.

## Do's and Don'ts

### Do:
- **Do** używać jednego akcentu `#F58224` tylko dla „teraz” i „główne”: aktywny gracz, jedna główna akcja, główna metryka, suma Tury.
- **Do** pisać `ink` (`#111111`) na pomarańczowym, zielonym, czerwonym, żółtym i kolorach graczy.
- **Do** używać palety Grafit i pisać UI po angielsku (dokumentacja po polsku).
- **Do** ładować Barlow Condensed i Inter lokalnie: aplikacja działa offline, bez CDN i zewnętrznych czcionek, skryptów i obrazów.
- **Do** animować tylko `transform` i `opacity` (wyjątek: tor 48×28 switcha, kolor błysku kropek).
- **Do** dawać stan `:active` każdemu elementowi, który da się stuknąć, i `:focus-visible` (obrys 2 px `accent`).
- **Do** trzymać 44 × 44 px minimum także na kiosku przy 1280×720: `max(44px, calc(N * var(--u)))`.
- **Do** trzymać tekst na kiosku ≥ `max(16px, calc(18 * var(--u)))`.
- **Do** oznaczać stany wyłączone `off` / `off-on-accent` (≥ 3:1) i tekst nieaktywnego przycisku `disabled-fg` (≥ 4,5:1).
- **Do** wybierać wartość z drabinki (typografia, odstępy, promienie, z-index, czasy), zamiast wpisywać nową.
- **Do** zaczynać każdy nowy Moment od wpisu w `ORDER` (`games/effects.ts`) przed Momentami padającymi tą samą lotką.
- **Do** dawać pustym danym `EmptyState` z jedną akcją, a brak porównania pokazywać jako „–”, nie jako 0.
- **Do** dopisywać zmianę decyzji z UI.md do UI.md w tym samym PR.

### Don't:
- **Don't** dodawać drugiego akcentu ani koloru per gracz poza Summary i Compare (zostaje do trybu drużynowego).
- **Don't** pisać białego tekstu na pomarańczowym (2,4:1).
- **Don't** używać emoji jako ikon ani pełnych serc (konturowe SVG; w tekście ♡).
- **Don't** animować liczb wyniku, kafelków lotek w Turze, wejścia karty Tury ani zmiany aktywnego gracza.
- **Don't** dodawać `:hover` poza `@media (hover: hover) and (pointer: fine)`. Pilot to dotyk.
- **Don't** używać `opacity` do stanu wyłączonego tekstu i ikon niosących informację (kontrast spada poniżej 3:1).
- **Don't** używać `#111` ani `#0A0A0B` wprost w CSS: `--ink`, `--bg`.
- **Don't** wpisywać `box-shadow` ani `rgba(…)` scrimu inline: `shadow-float`, `shadow-tag`, `scrim`.
- **Don't** nakładać na prawą kolumnę ani wiersz przycisków Ekranu wyników niczego poza przyciskami Pilota (karta Tury, toasty, bull-off).
- **Don't** reklamować telefonu na Ekranie wyników laptopa (QR, „on the pilot”).
- **Don't** kopiować wartości `px` z Pilota na Ekran wyników ani odwrotnie: dwie drabinki, dwie odległości.
- **Don't** ukrywać czytelności z daleka za estetyką: gdy ładniejsze koliduje z czytelnym z trzech metrów, wygrywa czytelne.
