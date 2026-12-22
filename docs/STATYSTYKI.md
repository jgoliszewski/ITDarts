# ITDarts: historia gier i statystyki (etap 2)

Postanowienia z grillingu z 2026-10-25 ([#4](https://github.com/jgoliszewski/ITDarts/issues/4)). Przebudowa statystyk („stats v2”) z grillingu z 2026-11-13 i 2026-11-16 (sesja, bez issue): pytanie „czy się poprawiam” najpierw, „kto lepszy” potem, ciekawostki na dole. Postanowienia „stats v3” z 2026-12-07 ([#18](https://github.com/jgoliszewski/ITDarts/issues/18)) są w [osobnej sekcji](#stats-v3-podsumowanie-i-profil-wszystkich-gier): Podsumowanie meczu, profil i Compare są wdrożone. Pojęcia są zdefiniowane w [GLOSSARY.md](../GLOSSARY.md), model danych w [ADR 0004](adr/0004-log-zdarzen-i-sqlite.md), a UI w [UI.md](UI.md).

## Co zapisujemy

- **Bieżący mecz** to log zdarzeń w SQLite, zapisywany po każdym zdarzeniu.
- **Po zakończeniu meczu** log jest kompaktowany do obowiązujących lotek. Nie trzymamy oryginalnej detekcji ani informacji, czy lotkę wpisano ręcznie.
- **Kontekst meczu:** gra i jej opcje, gracze w kolejności rzucania, kto zaczynał, data, status.
- **Lotka:** segment i mnożnik, gracz, numer w turze, czas, wynik przed i po, bust.
- **Współrzędne** z Board Managera zapisujemy, gdy przychodzą, tylko przy rzutach niepoprawianych i niedopisanych ręcznie. Rysuje je heatmapa ([UI.md](UI.md#heatmapa)).

## Gracze

- **Gracz** (zarejestrowany): profil zakładany wcześniej, wybierany przy starcie meczu. Zbieramy jego statystyki.
  - Zakładanie na ekranie „Players” w menu Pilota (tylko tam, setup meczu nie zakłada graczy).
  - Stałe ID i unikalne imię (bez względu na wielkość liter). Zmiana imienia nie rusza historii.
  - Scalanie dwóch profili z potwierdzeniem.
- **Gość:** „+ Guest” w setupie dodaje imię tylko na ten mecz (domyślnie „Guest 1”). Od gości nie zbieramy żadnych statystyk. Gościnnych meczów nie da się podpiąć pod profil założony później.
- **Usuwanie:**
  - archiwizacja ukrywa gracza z list i chipów, statystyki zostają;
  - anonimizacja na życzenie zmienia imię na „Deleted player”;
  - meczów nie usuwamy, bo psułoby to statystyki pozostałych.

## Co wchodzi do statystyk

- **Statystyki rzutowe** (średnie, liczniki, checkouty) zarejestrowanych graczy liczą się zawsze, także w meczach z gośćmi i w grze solo.
- **Winrate i head-to-head:** tylko zakończone mecze, w których grało co najmniej dwóch graczy i wszyscy są zarejestrowani, a gracz nie został wycofany z meczu. Mecz drużynowy się nie liczy ([DRUZYNY.md](DRUZYNY.md#statystyki)). Ta sama definicja (`matches.counts_results`) dotyczy minigierek, patrz „Winrate w minigierkach”.
- **„End match” w trakcie meczu** pyta, czy zapisać mecz do statystyk:
  - „Discard” usuwa mecz całkowicie, także z historii;
  - „Save” dodaje wszystkie tury do statystyk rzutowych. Checkout %, najkrótszy leg i rekordy liczą tylko dokończone legi. Mecz nie wchodzi do winrate.
- „End match” po skończonym legu bez match mode to zwykły koniec meczu i o nic nie pyta.
- **Mecz turniejowy** liczy się jak zwykły mecz; wolny los i walkower nie są meczami. Profil Gracza ma licznik „Tournaments won” (`tournamentsWon` w liście `GET /api/stats/players`): turnieje zakończone ze zwycięzcą, ex aequo też, bez względu na Okno ([TURNIEJE.md](TURNIEJE.md#statystyki-i-rekordy)).

## Statystyki X01

| Statystyka | Jak liczymy |
|---|---|
| Średnia | Punkty ÷ lotki × 3. Bust to 0 punktów, a jego lotki się liczą. |
| Średnia z pierwszych 9 | Jak wyżej, z pierwszych trzech tur legu. |
| Checkout % | Udane checkouty ÷ lotki rzucone przy wyniku do skończenia jedną lotką. |
| Najwyższy checkout | Największy wynik zamknięty jedną turą. |
| Najwyższa Tura (Highest visit) | Najwięcej punktów w jednej turze. Bust to 0 punktów. |
| Best leg | Najmniej lotek w wygranym legu, liczone tylko z **najczęściej granego wyniku startowego** gracza (remis w liczbie legów: wyższy wynik startowy) i podawane z dopiskiem, np. „15 darts · 301”. Bez podziału na pozostałe warianty (check-in, check-out). Statystyka zwraca też liczbę legów i najlepszy leg dla każdego granego wyniku startowego, żeby Compare mógł wybrać wynik najczęstszy łącznie u obu graczy („Best leg · 301”). |
| Bust rate | % tur zakończonych bustem (jedno miejsce po przecinku). Mniej znaczy lepiej. |
| 60+, 80+, 100+ | Liczba tur w przedziałach 60–79, 80–99 i od 100 w górę, każda tura liczy się raz. Od 2026-10-27 zamiast 100+, 140+, 180, pod poziom biura. Profil pokazuje główną liczbę jako **% tur** w przedziale, a sumę małym drukiem. Liczone z zapisanych tur, więc dotyczy też starszych meczów. |
| Winrate, head-to-head | Wygrane ÷ mecze według zasad wyżej. |

**Leg rozstrzygnięty [Limitem Tur](UI.md#limit-tur)** (od 2026-12-07) to wygrany leg zwycięzcy: wchodzi do wyniku meczu, legów i winrate. Jego Tury liczą się do wszystkich statystyk rzutowych, łącznie z próbami do Checkout % i tabeli double (to dokończony leg, tylko bez checkoutu). Best leg, Highest checkout i rekordy go nie widzą, bo żadna Tura nie ma checkoutu. W bazie nie ma osobnego pola: to leg ze zwycięzcą (`winner_position`) bez Tury z `checkout = 1`.

**Tabela double** (profil X01, pod statystykami; nie ma jej w Compare ani w podsumowaniu meczu): kolumny Double, Hit, Attempts i %, sortowane po próbach. Próba to lotka rzucona przy wyniku do zamknięcia jedną lotką, przypisana do double, którego ten wynik wymagał (wynik ÷ 2, 50 to bull). Trafienie to lotka, która zamknęła leg. Liczą się tylko Tury z check-out „double” i tylko dokończone legi, czyli ta sama pętla co Checkout %. Dla gracza, który gra wyłącznie double out, suma prób z tabeli równa się liczbie prób w Checkout %. Bull to double jak inne (w API `double: 25`).

Później (policzą się wstecz z zapisanych lotek): celność (% treble, sektory), ranking ([#6](https://github.com/jgoliszewski/ITDarts/issues/6)).

## Okna

- **Czasowe:** 7 dni, 30 dni, 3 miesiące, rok, all time.
- **W legach:** ostatnie 10, ostatnie 100, all.

**Przełącznik Okien** (od 2026-11-18) to jedna kontrolka. Na co dzień pokazuje cztery Okna: **30D, 3M, All, Last 10** (w minigierkach „Last 10 matches”, bo tam jeden leg to jeden mecz). Pozostałe trzy (7D, 1Y, Last 100) są pod przyciskiem **„More”**, który rozwija je w tym samym rzędzie. Gdy zapamiętane Okno jest jednym z ukrytych, przełącznik od razu pokazuje wszystkie siedem. Na telefonie rząd przewija się w bok zamiast łamać. Gracz, który danej gry nigdy nie grał, w Oknach All, Last 10 i Last 100 nie widzi przełącznika, tylko pusty stan „Pick … in New match”. W Oknie czasowym (np. 30D) przełącznik zostaje, a pod nim stoi „Nothing in the last 30 days” z przyciskiem „Show all time”.

**Bez trendu:** główny kafelek bez porównania (patrz Progres) mówi dlaczego: „No trend for All time”, „No trend · fewer than 3 legs before” (minigierki: matches), a Checkout % „No trend · fewer than 10 attempts”. Zmiana wartości procentowej jest w punktach procentowych („▲ 2.4 pp”).

**Recent matches** pokazuje profil każdej gry, nie tylko X01: do 10 ostatnich meczów tej gry w Oknie (w Oknie w legach minigierki: ostatnie 10 meczów), przeciwnicy w kolejności rzucania albo „Solo”, wynik ze strony gracza (X01: jego legi pierwsze, minigierki: wynik jak w Lobby).

## Progres

Profil odpowiada najpierw na „czy się poprawiam”, więc statystyki porównujemy z **poprzednim Oknem** (`GET /api/stats/players/:id`, pole `previous`; w minigierkach `previous` w odpowiedzi gry).

- **Okno czasowe** porównuje się z okresem tej samej długości tuż przed nim: dla 7 dni to `[teraz − 14 dni, teraz − 7 dni)`.
- **Okno w legach** (10, 100) porównuje się z poprzednimi 10 albo 100 legami gracza według świeżości. W minigierkach, które mają jeden leg na mecz, to poprzednie N meczów.
- **Brak porównania** (`null`): dla „All time”, gdy bieżące Okno nie ma żadnego legu (minigierki: meczu) i gdy poprzednie Okno ma mniej niż 3 legi (minigierki: 3 mecze). Samo Checkout % nie ma porównania, gdy bieżące albo poprzednie Okno ma mniej niż 10 prób checkoutu (jedno trafienie z jednej próby to nie 100%).
- **Strzałka zmiany** pokazuje różnicę liczbą, zieloną przy poprawie i czerwoną przy spadku. Statystyki, w których mniej znaczy lepiej (Bust rate, Darts per checkout), mają odwrócony kolor. X01: Average, First 9, Checkout %. Winrate bez strzałki.
- **Wykres Average** (`trend` w odpowiedzi): punkt to jeden mecz X01 z wybranego Okna, z Averagem gracza w tym meczu, rosnąco po czasie. Oś ma najwyżej 8 kroków (krok 5, 10, 20, 25 albo 50; dalej 100), więc gdy jeden mecz leży daleko od reszty, etykiety osi się nie zlepiają. Profil rysuje wykres od 3 punktów i tylko dla gracza (nie w Compare). Przerywana linia to Average całego Okna, ta sama liczba co na kafelku nad wykresem (ważona lotkami), a nie średnia z punktów. Mecz przecięty granicą Okna wchodzi do wykresu i do kafelków tylko z Turami, które mieszczą się w Oknie, więc jego punkt pokazuje Average tej części meczu.

## Inne gry

Każdy moduł gry w `games/` definiuje swoje statystyki liczone z zapisanych lotek, np. MPR w Cricket albo rekord w ATC. Lista, rekordy i tabele na `/stats` są w [GRY.md](GRY.md).

**Częstości „na mecz”.** Liczniki minigierek profil pokazuje jako średnią na mecz, a sumę małym drukiem. Mianownikiem jest liczba meczów, które mają klucz licznika (`having`, patrz „Profil i Compare”), razem z meczami, z których gracz został wycofany, bo jego lotki liczą się w sumach. Główna statystyka ze strzałką: Shanghai: hit rate; ATC i Full Board: Darts to finish; Cricket: MPR; 121: Highest target; Random Checkouts: Darts per checkout; Knockout: Average visit; Killer: Lives taken na mecz; Football: Goals na mecz; Gotcha: Gotchas na mecz; Bullseye: Points na mecz; Free throw: Average; Hare and Hounds: hit rate; Snakes and Ladders: Ladders na mecz; Tic-Tac-Toe: Squares stolen na mecz; Glass: Overflows na mecz (mniej lepiej); Closest: Best dart (mm, mniej lepiej); Halve-It: Halved na mecz (mniej lepiej); Survivor: Points taken na mecz; Catch 40: Points per target (punkty ÷ rozegrane cele, bo mecze mają różną długość).

**Winrate w minigierkach** liczymy jak w X01: do „versus played / won / winrate” wchodzą mecze zakończone, z co najmniej dwoma Graczami, bez Gości, bez remisu (`matches.counts_results`), w których gracz nie został wycofany. Osobno zwracamy liczbę rozegranych meczów (solo też, bez wycofanych). W grze tylko solo (Free throw) versus to 0 i profil pokazuje samo „Played”. W Oknie z grami solo i versus naraz winrate liczy się z versus, a solo wchodzi tylko do „Played”. Mecz zapisany przez „Save” i remis (np. ATC) nie wchodzą do winrate.

**Reguła ogólna:** klucz o nazwie zaczynającej się od `best` agreguje się na `/stats` jako maksimum, od `min` jako minimum, pozostałe klucze jako sumy. Mecz bez klucza nie wnosi zera: maksimum i minimum liczą się tylko z meczów, które klucz mają. Nowa gra dostaje to po samej nazwie klucza (`server/stats.ts`).

**Free throw** (od 2026-11-13) zapisuje w `stats` gracza: `darts`, `points`, `visits` (zakończone Tury), `best` (najwyższa Tura), `v60`, `v80` i `v100` (Tury od 60, 80 i 100 punktów). `/stats` sumuje je po meczach, ale `best` bierze jako maksimum. Pokazuje średnią z 3 lotek (`points / darts × 3`), liczniki i najwyższą Turę; lotki są w Fun facts. Lotki z coords trafiają do heatmapy (`GET /api/stats/heat?game=freethrow`, ta sama ścieżka co inne minigierki). Główna statystyka ze strzałką to Average; 60+/80+/100+ pokazujemy jako % Tur z sumą małym drukiem; najwyższa Tura zostaje maksimum (`best`, także w poprzednim Oknie). To gra solo, więc profil pokazuje samo „Played”, bez winrate. Profil X01, średnie X01 i head-to-head bez zmian. Bez rekordu.

**Hare and Hounds** (od 2026-11-27) zapisuje w `stats` gracza `darts`, `hits`, `hareWins` i `houndWins` (1, gdy wygrał w tej roli). Profil: Hit rate (główna, ze strzałką), Wins as hare i Wins as hound jako sumy z Okna (średnia na mecz czytałaby się jak odsetek) i Hits; Darts są w Fun facts. Winrate jak w innych grach versus. Bez rekordu.

**Catch 40** (od 2026-11-27) zapisuje `points`, `attempts` (rozegrane cele), `checkouts` (zamknięte cele) i `checkoutDarts` (lotki podejść zakończonych checkoutem, Tura z bustem jako 3 lotki). Profil: Points per target (`points ÷ attempts`, 2 miejsca, z „N points in M targets”; główna, ze strzałką), Points (suma punktów z Okna, bez strzałki, jak sumy w Hare and Hounds), Checkout % (`checkouts ÷ attempts`, z „N / M targets”) i Darts per checkout (`checkoutDarts ÷ checkouts`, mniej znaczy lepiej). Rekord: najwięcej punktów, osobny wariant na liczbę celów (opcja „Targets”, od 2026-11-27): `catch40` dla 40, `catch40:5`, `catch40:10` i `catch40:20`, tylko z gry rozegranej przez wszystkie cele; mecze sprzed opcji liczą się jako 40; tabela na `/stats` i kafelek w lobby jak w innych grach z rekordem.

**Bob's 27** (od 2026-11-27) zapisuje `darts`, `hits` (lotki w double rundy), `points` (wynik końcowy, 0 dla gracza, który odpadł), `outAt` (runda, w której odpadł, 0 gdy nie) i `completed` (1, gdy gracz przetrwał wszystkie 21 rund), a od stats v3 `bestStreak`. Profil (oraz Longest streak): Score (średni wynik końcowy na mecz, główna, ze strzałką; odpadnięty liczy się jako 0, a gra zakończona „End match” z bieżącym wynikiem tych, którzy jeszcze grali), Double hit rate (`hits ÷ darts`) i Games completed jako suma z Okna. Winrate jak w innych grach versus (wygrana solo to ukończenie gry, odpadnięcie solo to mecz bez zwycięzcy). Rekord: najwyższy wynik, jeden wariant `bobs27`, tylko z gry, którą gracz dograł do końca rundy bull; tabela na `/stats` i kafelek w lobby jak w innych grach z rekordem.

**Higher or Lower** (od 2026-11-16) zapisuje w `stats` gracza `visits` (ocenione Tury) i `survived` (Tury bez utraty życia), ze wszystkich gier meczu (First to powyżej 1). Statystyka „Visits survived” to `survived ÷ visits`. Tura urwana wycofaniem gracza nie jest oceniana, więc się nie liczy. Mecze zapisane wcześniej nie mają tych pól: to brak danych, nie zero, więc nie wchodzą ani do licznika, ani do mianownika.

## Stats v3: Podsumowanie i profil wszystkich gier

Postanowienia z grillingu z 2026-12-07 ([#18](https://github.com/jgoliszewski/ITDarts/issues/18)). Oba kroki są wdrożone (2026-12-07): krok 1 to Podsumowanie meczu, krok 2 profil i Compare. Ta sekcja opisuje działający kod. Opisy poszczególnych gier w „Inne gry” wyżej mówią, co gra zapisuje; listę wierszy profilu podaje tabela w „Profil i Compare”.

### Podsumowanie meczu

- **Mówi tylko o tym meczu.** Nie ma w nim „Distance walked” ani porównania ze średnią gracza. Są kolumny graczy w versus, heatmapa i „NEW PERSONAL BEST”, bo to zdarzenia tego meczu. Porównanie z historią jest tylko w profilu.
- **Szkielet podsumowania:** każda gra wypełnia te same cztery miejsca, w tej kolejności i bez nagłówków: Wynik, Skuteczność, Najlepsza chwila, Objętość ([GLOSSARY.md](../GLOSSARY.md)). Puste miejsce znika.
- **Procent zawsze z licznikami:** „25%” i małym drukiem obok „1 / 4”.
- **Wiersz bez danych znika**, a gracz bez wartości (np. bez żadnego checkoutu) ma „–”.
- **Goście** mają liczby na równi z Graczami, bez PB.
- **Gracz wycofany z meczu** nie ma Miejsca, tylko „Left”.
- **„End match” z „Save”** pokazuje liczby z tego, co rozegrano, bez wiersza Miejsce: w meczu przerwanym przed rozstrzygnięciem silnik nie zapisuje miejsca nikomu.

| Gra | Wynik | Skuteczność | Najlepsza chwila | Objętość |
|---|---|---|---|---|
| X01 (bez zmian w kroku 1) | Average, legi | First 9, Checkout %, Bust rate | Highest visit, Highest checkout, Best leg | 60+/80+/100+, Darts |
| 121 | Najwyższy cel | Attempts won, Darts per checkout | Highest checkout | Darts |
| Catch 40 | Points, Points per target | Checkout %, Darts per checkout | Highest checkout, cele za 3 punkty | Darts |
| Random Checkouts | Checkouts | Darts per checkout, First visit | Highest checkout | Darts |
| ATC, Full Board | Darts do końca | Hit rate | Najdłuższa seria trafień | Darts |
| Shanghai | Points | Hit rate | Shanghais, najlepsza runda | Darts |
| Cricket | Points, zamknięte sektory | MPR | Najlepsza Tura w Marks | Tury z 3 … 9 Marks, White Horse, Darts |
| Bob's 27 | Score, Out at albo Completed | Hit rate | Najdłuższa seria rund z trafieniem | Darts |
| Killer | Miejsce | Hit rate w cudze numery | Lives taken | Darts |
| Knockout | Miejsce | Average visit | Highest visit | Tury |
| Higher or Lower | Miejsce | Visits survived | Highest visit | Tury |
| Gotcha | Miejsce | Average visit | Gotchas, Highest visit | Darts |
| Football | Goals | Lotki na gola | Najszybszy gol | Darts |
| Bullseye | Points | Bull hit rate | Najlepsza Tura | Darts |
| Free throw | Average | 60+/80+/100+ jako % Tur | Highest visit | Darts |
| Hare and Hounds | Rola i wynik | Hit rate | Najmniejszy i końcowy Gap | Darts |
| Snakes and Ladders | Miejsce | Ladders, Snakes | | Darts |
| Tic-Tac-Toe | Miejsce (punkty drużyny) | Squares taken | Squares stolen | Darts |
| Glass | Miejsce | Overflows | | Darts |
| Closest | Miejsce | Best dart (mm) | | Darts |
| Halve-It | Miejsce | Halved | | Darts |
| Survivor | Miejsce | Points taken | | Darts |

Wiersze układa `web/src/summary.ts` (`summaryRows`), X01 zostaje przy `x01Rows`. Definicje, które nie wynikają z nazwy:

- **Highest checkout** (121, Catch 40, Random Checkouts): największy wynik zamknięty jedną Turą, czyli reszta na początku Tury, która zamknęła. Nie mylić z celem.
- **Darts per checkout:** lotki podejść zakończonych checkoutem; Tura z bustem liczy się jako 3 lotki.
- **3-point targets** (Catch 40): cele zamknięte za 3 punkty.
- **Darts to finish** (ATC, Full Board): lotki gracza w chwili ukończenia; kto nie ukończył, ma zamiast tego „Darts”.
- **Longest hit streak:** kolejne lotki, które się policzyły, także przez granicę Tur. W Bob's 27 seria liczy rundy z co najmniej jednym trafieniem.
- **Best round** (Shanghai) i **Best visit** (Cricket w Marks, Bullseye w punktach): najlepsza pojedyncza Tura.
- **3 marks … 9 marks, White Horse** (Cricket): patrz [niżej](#cricket-tury-według-marks-i-white-horse).
- **Place** (Killer, Knockout, Higher or Lower, Gotcha, Snakes and Ladders, Tic-Tac-Toe, Glass, Closest, Halve-It, Survivor): Killer i Knockout według kolejności odpadania (kto odpadł później, jest wyżej; ta sama runda w Knockoucie to to samo miejsce), Higher or Lower i Gotcha według wygranych gier, Snakes and Ladders według pola na końcu, Tic-Tac-Toe według punktów drużyny, Glass według żyć (odpadli według kolejności odpadania), Closest według sumy, a przy równej sumie według najlepszej lotki, Halve-It i Survivor według wyniku. Remis dzieli miejsce.
- **Hit rate as killer:** lotki, które zabrały życie ÷ lotki rzucone ze statusem killera (razem z pudłami dopisanymi przy zamknięciu Tury). Lotka może zabrać do 3 żyć, więc trafienia to `taken` − `extra` (`extra`: życia ponad pierwsze z danej lotki). Mecze sprzed 2026-12-22 nie mają `extra`: tam jedna lotka zabierała jedno życie.
- **Average visit** w Gotcha: punkty Tur ÷ Tury, bust to 0 punktów.
- **Fastest goal** (Football): najmniej lotek gracza od zdobycia piłki do gola; lotka, która zdobyła piłkę, się nie liczy.
- **Bull hit rate** (Bullseye): lotki w 25 lub 50 ÷ lotki.
- **Role, Closest gap, Final gap** (Hare and Hounds): „Gap” jak na ekranie gry, najmniejszy w meczu i końcowy, ten sam u obu graczy.

### Gra wspólna

- **Tryby:** 121 z co najmniej dwoma graczami, Random Checkouts z opcją Co-op, ATC i Full Board w Co-op. Random Checkouts bez Co-op to rywalizacja: każdy ma pełny zestaw liczb.
- **Podsumowanie:** liczby składu są główne (według tabeli wyżej, jako kafelki), a pod nimi stoi tabela z Wkładem graczy. Silnik podaje je osobno: skład w `view.team`, Wkład w `stats` gracza. Kafelki w trakcie gry też czytają liczby składu. Wkład:
  - 121 i Random Checkouts: lotki, zamknięte checkouty (klucz `ownCheckouts`), najwyższy własny checkout. Bez procentów na gracza, bo podejście jest wspólne.
  - ATC i Full Board: lotki, trafienia, hit rate, najdłuższa własna seria.
- **Profil:** wskaźnik opisujący całe podejście („Attempts won” w 121, „Darts per checkout” w Random Checkouts) liczy się tylko z meczów solo. Mecz gry wspólnej dokłada do profilu własne liczniki gracza (lotki, zamknięte checkouty) i „Played”. Dlatego w 121 i Random Checkouts gracz gry wspólnej nie ma w `stats` kluczy `checkouts`, `attempts`, `checkoutDarts` ani `firstVisit`: sumy profilu z tych kluczy pochodzą wyłącznie z meczów, w których podejście było jego. Wynik składu żyje tylko w Rekordzie składu.
- Gracz, który grał wyłącznie grę wspólną w 121 albo Random Checkouts, widzi przy takim wskaźniku „–” i „no data yet · play solo for this”. Profil rozpoznaje to po kluczu `ownCheckouts`; ATC i Full Board Co-op nie zostawiają takiego śladu, więc tam jest samo „no data yet”.
- **Mecze gry wspólnej sprzed stats v3** (121 co-op od 2026-11-04, Random Checkouts Co-op) zapisały każdemu graczowi `attempts` i `checkouts` całego podejścia. Nie da się ich odróżnić od solo po samych `stats`, więc wchodzą do „Attempts won”, „Darts per checkout” i „First visit”. Znika to samo, gdy te mecze wyjdą z Okna.

### Profil i Compare

- **Profil** ma te same miejsca co Podsumowanie: Wynik i Skuteczność jako średnie z Okna, Najlepsza chwila jako maksimum z Okna (w „Fastest goal” minimum). Wiersz „Darts” zniknął ze statystyk gry i jest w „Fun facts”. Sumy małym drukiem zostają.
- **Główna statystyka ze strzałką** zostaje jak w „Częstości na mecz”, poza dwiema zmianami: 121 ma Najwyższy cel (średni z Okna), a ATC i Full Board Darts do końca (mniej znaczy lepiej).
- **Compare** pokazuje te same wiersze co profil. Wskaźnik całego podejścia (w tabeli z gwiazdką) znika, gdy jeden z graczy ma mecz, który się do niego liczy, a drugi ma w Oknie tylko takie, które się nie liczą; notka nad wierszami wymienia pominięte wiersze i mówi dlaczego. Gracz bez żadnego meczu w Oknie ma własną notkę i „–”.

| Gra | Główna | Pozostałe wiersze |
|---|---|---|
| 121 | Highest target\* (średni) | Attempts won\*, Darts per checkout\*, Highest checkout |
| Catch 40 | Points per target | Points, Checkout %, Darts per checkout, Highest checkout, 3-point targets na mecz |
| Random Checkouts | Darts per checkout\* | Checkouts na mecz (razem z zamkniętymi w grze wspólnej), First visit\*, Highest checkout |
| ATC, Full Board | Darts to finish\* (średnie) | Hit rate, Longest hit streak |
| Shanghai | Hit rate | Points na mecz, Shanghais na mecz, Best round |
| Cricket | MPR | Points na mecz, Sectors closed na mecz, Best visit (marks); w profilu tabela „Visits by marks” (3 marks … 9 marks, White Horse), w Compare te same wiersze jako sumy z Okna |
| Bob's 27 | Score | Hit rate, Games completed, Longest streak (rounds) |
| Killer | Lives taken na mecz | Average place, Hit rate as killer |
| Knockout | Average visit | Average place, Highest visit |
| Higher or Lower | Visits survived | Average place, Highest visit |
| Gotcha | Gotchas na mecz | Average place, Average visit, Highest visit |
| Football | Goals na mecz | Darts per goal, Fastest goal |
| Bullseye | Points na mecz | Bull hit rate, Best visit |
| Free throw | Average | 60+/80+/100+ jako % Tur, Highest visit |
| Hare and Hounds | Hit rate | Wins as hare, Wins as hound, Hits |
| Snakes and Ladders | Ladders na mecz | Average place, Snakes na mecz |
| Tic-Tac-Toe | Squares stolen na mecz | Average place, Squares taken na mecz |
| Glass | Overflows na mecz | Average place |
| Closest | Best dart (mm) | Average place |
| Halve-It | Halved na mecz | Average place |
| Survivor | Points taken na mecz | Average place |

\* wskaźnik całego podejścia: mecz gry wspólnej się do niego nie liczy.

- **Liczba tylko z meczów, które ją mają.** Serwer zwraca obok sum Okna (`totals`, `matches`) pole `having`: dla każdego klucza te same sumy i liczba meczów policzone wyłącznie z meczów, których `stats` ten klucz zawierają. Wiersz oparty na nowym kluczu liczy licznik i mianownik z `having` tego klucza, więc mecz sprzed stats v3 nie zaniża wyniku (np. „Hit rate as killer” bierze zabrane życia tylko z meczów, które liczyły lotki killera). To samo pole ma poprzednie Okno.
- **„from N of M matches”** małym drukiem stoi pod wierszem, gdy liczy się z mniejszej liczby meczów niż ma Okno. Powody: mecz sprzed wdrożenia, gra wspólna, mecz nierozstrzygnięty (średnie Miejsce), mecz, którego gracz nie ukończył, w tym przegrany versus („Darts to finish”), mecz 121 bez zamkniętego celu („Highest target”) i mecz bez wartości w wierszu Najlepszej chwili (np. „Fastest goal” bez gola), więc dopisek bywa też w Oknie z samymi nowymi meczami. W każdym Oknie, nie tylko „All”.
- **Bez danych** wiersz pokazuje „–” i „no data yet”.
- **Strzałka** głównej statystyki wymaga 3 meczów w poprzednim Oknie, które mają klucz tej statystyki, nie 3 dowolnych.
- **Średnie Miejsce** („Average place”, mniej znaczy lepiej) zastępuje w profilu Miejsce z Podsumowania.
- **Odstępstwa od tabeli Podsumowania:** Hare and Hounds nie ma w profilu Gap (ta sama liczba jest dobra dla ogara i zła dla zająca, a `stats` nie dzielą jej po roli); checkouty zamknięte w grze wspólnej (`ownCheckouts`) w 121 nie mają wiersza (w Random Checkouts wchodzą do „Checkouts”), a lotki z gry wspólnej wchodzą do „Darts” w Fun facts.

### Skąd są liczby

- **Silnik liczy liczby z logu zdarzeń** i zapisuje je po meczu w `stats` gracza (`match_players.stats`), jak dotąd. Klucz z nazwą od `best` to maksimum, od `min` minimum, `place` to miejsce; klucza nie ma, gdy nie ma wartości. Liczby składu (`team`) nie trafiają do bazy. Nie budujemy odtwarzania zapisanych meczów: po zapisie nie ma w bazie ziarna losowania, numerów Killera, momentu wycofania gracza ani lotek Gości, więc dla większości gier wynik byłby niepełny.
- **Mecze sprzed wdrożenia** nie mają nowych pól: to brak danych, nie zero, więc nie wchodzą ani do licznika, ani do mianownika (ta sama reguła co w Higher or Lower). Profil w Oknie „All” mówi, z ilu meczów liczba jest liczona. X01 liczy się z zapisanych Tur, więc jego to nie dotyczy.
- **Ziarno losowania** (Random Checkouts, ATC Random, Cricket Random, Football na single) **i numery graczy w Killerze** zapisujemy w `options` zakończonego meczu (klucze `seed` i `numbers`, numery po ostatnim przelosowaniu), żeby mecz dało się kiedyś odtworzyć. Opis gry, wariant rekordu i Rematch ich nie widzą: Rematch losuje od nowa.

### Cricket: Tury według Marks i White Horse

Postanowienia z grillingu z 2026-12-21 (sesja, bez issue), pierwszy krok przeróbki statystyk Cricketa.

- **Marks w Turze** to Marks, które się policzyły: zamknęły sektor albo dały punkty. Ta sama liczba co w MPR, Best visit i Momencie „Marks in visit”. Mark na sektorze zamkniętym u wszystkich (albo na własnym zamkniętym, gdy nikt nie ma go otwartego) to 0.
- **Kosze 3, 4, 5, 6, 7, 8 i 9 są rozłączne:** każda Tura wpada do jednego (Tura z 7 Marks to tylko „7 marks”, nie też „5 marks”). Więcej niż 9 w Turze się nie da, a Tury z 0–2 Marks nie mają kosza.
- **Liczy się każda Tura gracza,** także ostatnia zwycięska (np. 6 Marks w 2 lotkach) i Tura urwana przez „End match” z „Save”, tak jak Best visit. Lotki po zwycięskiej się nie liczą.
- **White Horse** liczymy tak jak Moment o tej nazwie: trzy treble w jednej pełnej Turze na trzech różnych numerach, w które strona (gracz, w drużynach drużyna) nie miała jeszcze Marka. Taka Tura liczy się też w „9 marks”. Treble na już napoczętym numerze to nie White Horse, choć Tura może mieć 9 Marks.
- **Podsumowanie meczu:** wiersze „3 marks” … „9 marks” i „White Horse” po Best visit (marks), przed Darts, z gołymi liczbami jak 60+/80+/100+ w X01. Zostają także wtedy, gdy wszyscy mają 0. Solo: te same liczby jako kafelki.
- **Drużyny:** w tabeli graczy każdy ma liczby ze swoich Tur, w tabeli drużyn suma jej graczy ([DRUZYNY.md](DRUZYNY.md#statystyki)).
- **Zapis:** klucze `marks3` … `marks9` i `whiteHorses` w `stats` każdego gracza Cricketa, zawsze, także z zerem (gracz wycofany przed pierwszą lotką ma same zera).
- **Profil** (od 2026-12-21, wariant A z makiet w `.scratch/marks/profil.html`): nie osiem kafelków, tylko sekcja „Visits by marks” pod kafelkami, ułożona jak tabela Doubles w X01. Wiersz na 3 marks … 9 marks i ostatni na White Horse (z obwódką i paskiem w kolorze akcentu). Kolumny: liczba marków, pasek względem najczęstszego wiersza, „Times” (suma z Okna) i „Per match”. Wiersz z zerem jest wyszarzony, ale zostaje. Bez strzałki: główną zostaje MPR.
- **Compare:** te same osiem wierszy jako sumy z Okna obok siebie.
- **Mecze sprzed wdrożenia** nie mają tych kluczy: brak danych, nie zero. Tabela liczy się z meczów, które klucze mają (`having`), i pod spodem dopisuje „from N of M matches”; gdy żaden mecz Okna ich nie ma, tabeli nie ma. Starych meczów nie odtwarzamy z zapisanych lotek.

### Szczegóły meczu z historii

Postanowienia z grillingu z 2026-12-21 (sesja, bez issue).

- **Wejście:** stuknięcie wiersza w „Recent matches” na profilu gracza, w każdej grze. Na razie tylko stamtąd (karta „Last match” w lobby tam nie prowadzi).
- **Gdzie:** osobna strona `/stats/:id/match/:matchId`, tylko na urządzeniu, które ją otworzyło. Lobby, TV i Pilot nic o niej nie wiedzą, więc przeglądanie historii nikomu nie przerywa gry. „Back” wraca do profilu. Otworzyć może każdy, kto widzi `/stats`.
- **Treść:** to samo co Podsumowanie meczu po meczu: nagłówek (kicker, zwycięzca, wynik), w drużynach tabela drużyn, tabela graczy obok siebie (solo: kafelki) i heatmapa. Nad tym data i opis gry. Bez przycisków Rematch, New match i Back to lobby. Układ jak Podsumowanie na telefonie (wszystko pod sobą), na każdym ekranie.
- **Tylko zapisane dane,** bez odtwarzania meczu (patrz „Skąd są liczby”):
  - wiersz wyniku: w X01 legi albo sety, w minigrach wyniki graczy tak jak w lobby i „Recent matches” (np. punkty Cricketa), bo zdanie wyniku gry nie trafia do bazy;
  - X01 liczy się z zapisanych Tur; Gość ma „–” i nie ma go na heatmapie, a pod tabelą stoi „Guests' darts are not saved”. W minigrach Gość ma liczby, bo jego `stats` są zapisane;
  - Random Checkouts nie ma listy „Checkouts”, a gra wspólna kafelków składu, tylko Wkład graczy.
- **Mecz sprzed nowszych liczb** otwiera się z tym, co ma. Gra zapisuje od pierwszej lotki stały zestaw kluczy (np. Cricket `marks3` … `whiteHorses`); gdy meczowi brakuje któregoś z nich u wszystkich graczy, wiersz oparty na nim zostaje z „–”, zamiast zniknąć, a nad tabelą stoi „Saved before some figures were kept”. Wiersz pusty z innego powodu (np. Darts per checkout bez checkoutu) znika tak samo jak po meczu.
- **Cricket bez heatmapy** w profilu gracza i w szczegółach meczu z historii (2026-12-21: przy Cricket nic nie mówi). Podsumowanie po meczu na TV i telefonie ma ją dalej.

### Poza zakresem

Zapis lotek Gości i momentu wycofania gracza, ranking ([#6](https://github.com/jgoliszewski/ITDarts/issues/6)).

## Rekordy biura X01

Na `/stats`, all time, bez wyboru Okna, tylko Gracze (Goście nie zostawiają Tur). Trzy rodzaje tabel top 10 (`GET /api/stats/records?game=x01`, ten sam kształt `RecordTable` co rekordy minigierek):

- **Highest visit:** najwięcej punktów w jednej Turze.
- **Highest checkout:** największy wynik zamknięty Turą, tylko dokończone legi.
- **Best leg** osobno dla każdego granego wyniku startowego (klucz `leg:301`, „Best leg · 301”): wygrany leg z najmniejszą liczbą lotek.

Konwencje jak przy rekordach minigierek (`Db.records`): jeden wiersz na gracza i mecz (najlepsza wartość z meczu), ten sam gracz może wystąpić wiele razy, najlepsze pierwsze, przy remisie wcześniejszy pierwszy. Tabela bez wierszy się nie pojawia.

**Bez Ekranu rekordu i bez Momentu „New record” w X01:** moduł X01 nie ma definicji rekordu (`GAMES.x01.record`), bo ta definicja włączałaby oba ([GRY.md](GRY.md#rekordy-i-ekran-rekordu)). Rekordy X01 liczy samo `/stats` z zapisanych Tur.

## Lista graczy

- **Average X01 z 30 dni** (jak dotąd) i obok niego Average z poprzednich 30 dni (`avgPrev`), z którego widok liczy strzałkę. Brak (`null`) przy mniej niż 3 legach w tamtym okresie.
- **Liczba meczów** z ostatnich 30 dni, wszystkie gry, bez meczów, z których gracz został wycofany (wcześniej liczba z całej historii).

## Ciekawostki

Mała sekcja „Fun facts” na dole profilu: **Darts** (liczba rzuconych lotek; w minigierkach z dopiskiem „from N of M matches”, gdy nie każdy mecz Okna liczył lotki) i **Distance walked** (przeniesione spod heatmapy). Nie podświetlamy ich w Compare, bo więcej nie znaczy lepiej.

## Prezentacja

- Widok „Stats” jest tylko do odczytu i otwiera się z dowolnego urządzenia w LAN bez przejmowania Pilota.
- Zawartość: lista graczy, profil gracza z oknami i progresem, rekordy biura X01, head-to-head.
- **Układ `/stats`** (od 2026-12-03): karty graczy, obok „This month” i podia top 3 rekordów wybranej gry (pełne tabele top 10 zniknęły). Chipy gier stoją w jednym przewijanym rzędzie na grupę gier (poniżej 600 px). Szczegóły w „Nowy wygląd” niżej.
- **Kolory** (D3, od 2026-11-18): dane są bez pomarańczu. Linia i kropki wykresu Average oraz paski w tabeli double mają kolor drugiego poziomu tekstu, a obie liczby head-to-head kolor tekstu. Pomarańcz zostaje na głównej metryce profilu, na #1 w rekordach i na głównym przycisku. Strzałki zmiany są zielone albo czerwone, jak w „Progres”. Kolory graczy (różowy, turkusowy, żółty, zielony) są tylko w Compare i podsumowaniu meczu ([UI.md](UI.md#podsumowanie-meczu)).
- **Profil** (od 2026-11-18): nad wyborem gry stoi nagłówek gracza (wariant A, niżej). Główna zmiana ma postać pigułki („▲ 2.4 pp” na zielonym albo czerwonym tle). Pod osią wykresu Average są daty pierwszego, środkowego i ostatniego meczu. Double z mniej niż 5 prób są przygaszone. Gracz, który nigdy nie grał, widzi „Dee hasn't played yet. Pick Dee in New match.”, a gracz bez meczów danej gry w Oknie w legach „… hasn't played Football yet”. Puste Okno czasowe pokazuje „Nothing in the last 30 days” i „Show all time”.
- **Zarchiwizowany gracz** jest na liście z `GET /api/stats/players` z flagą `archived`, więc profil ma jego imię i awatar.
- **Heatmapa w profilu gracza** z wybranej gry i okna ([UI.md](UI.md#heatmapa)), a „Distance walked” w km jest w sekcji ciekawostek na dole profilu.
- **Porównanie graczy** na `/stats/compare`, wejście przyciskiem „Compare” na liście graczy:
  - dokładnie dwóch zarejestrowanych graczy, wybieranych w dwóch polach „X VS Y” pod oknem czasu (od 2026-10-28; wcześniej chipy 2–4), plus gra i okno;
  - pas z awatarami, licznik „N better in M” i wiersze z paskami (wariant V1, „Nowy wygląd” niżej), pod nimi heatmapa w kolorach graczy. Head-to-head zostaje w profilu;
  - gdy jeden z graczy nie ma danej gry w Oknie, nad wierszami stoi notka „Dee has no Football in this window.”.
- **Distance walked:** każda Tura to przejście do tarczy i z powrotem, czyli 2 × odległość od linii do tarczy (`ocheMeters` w `config.json`, domyślnie 2,37 m). Bull-off się nie liczy.
- W trakcie meczu Ekran wyników pokazuje tylko to, co ustala [UI.md](UI.md). Historii tam nie ma.
- Makiety widoku robimy przy implementacji statystyk.
- **Nowy wygląd** (wdrożony 2026-12-03 z prototypu z 2026-12-02, razem z własnymi awatarami, [UI.md](UI.md#własne-awatary)). „This is me” i automatyczne otwieranie profilu na telefonie zniknęły. Dane: `GET /api/stats/players` (każdy gracz poza usuniętymi, z `avatar`, `archived`, `spark`: Average X01 z ostatnich 10 meczów w 30 dniach, od najstarszego, `records`: rekordy, które gracz trzyma, także w drużynie, `fav`: najczęściej grana gra) i `GET /api/stats/month` (`Stats.month()`).
  - **`/stats` (wariant S3), zarazem lista Players** ([UI.md](UI.md#players)):
    - nagłówek „Players” z pomarańczowym „Compare”, a pod nim chipy gier;
    - po lewej karty graczy: awatar, odznaka z liczbą rekordów, Average z 30 dni ze strzałką zmiany, sparkline w kolorze gracza, liczba meczów i ostatni mecz;
    - po prawej „This month” (Form of the month, Newest record, Most matches, Hot streak; kafel bez danych znika), a pod tym „Records · all time” wybranej gry jako podia top 3;
    - ostatnia karta „+ New player”, a pod kartami „Show archived (N)”;
    - na telefonie wszystko w jednej kolumnie.
  - **Profil (wariant A):**
    - nagłówek z dużym awatarem na tle, które przechodzi z koloru gracza w kolor karty;
    - imię, pigułki rekordów i linia „N matches in 30 days · last played … · plays X most”;
    - w rogu nagłówka „Manage” (okno ze zmianą imienia, Merge, Archive i Delete, tylko Pilot), a ołówek na awatarze otwiera konfigurator awatara;
    - dalej gry, okna i statystyki jak dotąd, bez „This is me”.
  - **Compare (wariant V1):**
    - pas z dwoma awatarami i „VS” na tle w kolorach obu graczy;
    - licznik „N better in M”;
    - wiersze w grupach Scoring / Finishing / Results z wartościami po bokach.

    Paski mają prawdziwą skalę: 31% wypełnia 31% paska. Średnie i procenty liczymy do 100, Turę do 180, a najlepszy leg do 30 lotek. Lepsza wartość ma kolor gracza, a wiersz, w którym mniej znaczy lepiej, ma podpis „lower is better”. Heatmapa i dystans pod spodem zostają jak dotąd, dystans jako wiersz bez paska w Results. W minigrach skali nie ma, więc paski idą do większej z dwóch wartości, a wiersze są w jednej grupie „Stats”.
  - **Kolory graczy** w nowym wyglądzie: karty, sparkline, profil i Compare używają własnego koloru gracza ([UI.md](UI.md#własne-awatary)), a nie kolorów miejsc. Zasada D3, że dane są bez pomarańczu, zostaje.
  - **Kafle „This month”** (rozstrzygnięte 2026-12-03), liczone od 1. dnia bieżącego miesiąca:
    - **Form of the month:** najwyższy Average w tym miesiącu wśród graczy z co najmniej 3 meczami;
    - **Newest record:** najnowszy rekord ustanowiony w tym miesiącu;
    - **Most matches:** gracz z największą liczbą meczów w tym miesiącu;
    - **Hot streak:** najdłuższa seria wygranych meczów z rzędu w tym miesiącu, tylko w meczach z przeciwnikiem, od 2 wygranych.
  - Lobby kiosku pokazuje „Form of the month” jako „Player of the month” i tę samą „Hot streak” ([UI.md](UI.md#lobby-i-qr)).

## Backup

- Serwer kopiuje bazę przy starcie i po każdym zakończonym meczu do folderu `backups/` i trzyma ostatnie 30 kopii.
- Opcjonalny drugi folder z konfiguracji, np. zsynchronizowany OneDrive.
- Eksportu CSV/JSON nie robimy, bo plik SQLite sam w sobie jest eksportem.

## Poza zakresem

- Celność (% treble, sektory): patrz „Później” przy statystykach X01.
- Ranking: [#6](https://github.com/jgoliszewski/ITDarts/issues/6).
- Import historii z konta Autodarts.
