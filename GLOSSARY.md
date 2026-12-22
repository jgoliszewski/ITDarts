# ITDarts

Własna aplikacja do biurowej tarczy Autodarts: zasady gier, stan meczu i prezentacja wyniku. Rozpoznawanie lotek zostaje po stronie Autodarts.

## Sprzęt i detekcja

**Tarcza**:
Fizyczna tarcza w biurze razem z kamerami i Raspberry Pi, na którym działa Board Manager.
_Avoid_: board (w rozmowie), dartboard

**Board Manager**:
Oprogramowanie Autodarts na Pi, które rozpoznaje lotki i wystawia lokalne API w LAN. Źródło prawdy o tym, co wylądowało na tarczy.
_Avoid_: BM (w dokumentach), serwer Autodarts

**Rzut**:
Jedna lotka wykryta przez Board Manager (segment i mnożnik).
_Avoid_: throw, lotka (jako zdarzenie)

**Takeout**:
Wyjmowanie lotek z tarczy po turze. Board Manager sygnalizuje jego początek i koniec.
_Avoid_: zbieranie, clear

## Ekrany

**Ekran wyników**:
Urządzenie, które tylko wyświetla stan meczu, bez wprowadzania danych.
_Avoid_: scoreboard, TV

**Pilot**:
Urządzenie (np. telefon), z którego gracze startują mecz i poprawiają rzuty. W danej chwili jest dokładnie jeden.
_Avoid_: kontroler, remote

**Lobby**:
Widok Ekranu wyników, gdy nie trwa mecz: dashboard z „New match”, turniejami, najnowszym rekordem, ostatnim meczem (z „Rematch”), meczami z 7 dni, serią wygranych, Graczem miesiąca oraz kaflami Players i Effects. Telefon-Pilot ma na swoim ekranie startu część z nich i kafelki wszystkich rekordów.
_Avoid_: ekran startowy, home

**Awatar**:
Koło we własnym kolorze gracza z inicjałami, ikoną albo ludzikiem; kolor jest unikalny, szary może mieć wielu ([UI.md](docs/UI.md#własne-awatary)). Gość dostaje inicjały w kolorze, którego nikt w składzie nie ma. Zastępuje imię tam, gdzie się nie mieści (Cricket, stos awatarów w Rematch, „Numbers” w Killerze), a w wielu miejscach stoi obok imienia ([UI.md](docs/UI.md#awatary-graczy)).
_Avoid_: ikona gracza, profilówka

**Panel tarczy**:
Część Pilota ze statusem połączenia i akcjami na Board Managerze: reset, detekcja, kalibracja, restart.
_Avoid_: ustawienia, settings

**Tarcza w hero**:
Narysowana tarcza w grach z tarczą na Ekranie wyników: pokazuje, w co trafić, i stan celów gracza, który rzuca. To obraz, nie fizyczna Tarcza. Komponent `HeroBoard`; do wklikiwania lotek (telefon, laptop) służy osobny `Dartboard`, a `TargetBoard` (tło Heatmap i Test board) to `HeroBoard` bez celów: te same pola i ten sam pas z numerami.
_Avoid_: minitarcza, plansza, tarcza celów

**Pierścień numerów**:
Pas z numerami 1–20 wokół tarczy w hero. Składa się z Segmentów, po jednym na sektor, a numery są obrócone promieniście.
_Avoid_: obwódka, ramka z numerami

**Segment** (w hero):
Jedno pole Pierścienia numerów: sektor 1–20 albo bull (pierścień wokół zewnętrznego bulla). Ma stan (cel, zaliczony, własny numer killera, poza grą, zamknięty u wszystkich, bez celu), kolor tego stanu i Kreski stanu. Nie mylić z segmentem Rzutu z Board Managera.
_Avoid_: kafelek (kafelek to lotka), pole, klocek

**Ciąg**:
Sąsiednie Segmenty (5 sąsiaduje z 20) w tym samym kolorze albo, dla obrysu, z tym samym Ringiem celu i kolorem: rysują się jako jeden pas albo jeden obrys. Segmenty w różnych kolorach nie tworzą Ciągu, nawet gdy sąsiadują.
_Avoid_: grupa, blok, seria

**Kreski stanu**:
Do trzech (w Killer pięciu) łuków na wewnętrznej krawędzi Segmentu: znaczniki Cricketa, życia albo ładowanie w Killer, S, D i T w Shanghai. Pełna kreska to „jest”, pusta to „jeszcze nie”. Nie mylić ze znacznikami w siatce Cricketa ani z kropkami lotek.
_Avoid_: pipsy, kropki (kropki to lotki Tury na tarczy), znaczniki (w tym znaczeniu)

**Ring celu**:
Ta część sektora, w którą trzeba trafić: cały sektor, duży single, double albo treble (dla bulla bullseye). Widać go tylko na tarczy jako obrys i pełne kolory, a Pierścień numerów go nie powtarza. Nie mylić z ringami ledów ([MAPA.md](docs/MAPA.md)).
_Avoid_: pierścień (samo słowo), obwód, obrys celu

## Mecz

**Tura**:
Do trzech Rzutów jednego gracza, zakończonych Takeoutem. W angielskim UI: visit.
_Avoid_: kolejka, runda

**Limit Tur**:
Opcja X01: każdy gracz ma w legu najwyżej N Tur (10, 15 albo 20). Po N-tej Turze ostatniego gracza leg wygrywa najmniejszy wynik do zejścia, a remis rozstrzyga bull-off ([UI.md](docs/UI.md#limit-tur)). W angielskim UI: „Max rounds”, w opisie meczu „15 rounds”.
_Avoid_: limit rund, limit rzutów

**Poprawka**:
Podmiana jednego Rzutu w bieżącej Turze na inny segment, wybrany na Pilocie.
_Avoid_: edycja, korekta

**Duży single / mały single**:
Single w polu między treblem a double (duży, inaczej zewnętrzny) albo między 25 a treblem (mały, inaczej wewnętrzny). Granica leży w połowie szerokości treble, 103 mm od środka: od 103 mm (włącznie) to duży single (`SINGLE_SPLIT_MM`, ta sama w Football i Bullseye). Rozstrzygają go coords Rzutu, a bez coords Rzut liczy się jako duży single (Football w Big singles) albo jako mały (Bullseye).
_Avoid_: single outer/inner (w UI: „Big singles”)

**Undo**:
Cofnięcie ostatniego Rzutu. Przy pustej Turze cofa do poprzedniej Tury.
_Avoid_: cofnij turę

**Takeout done**:
Ręczne zakończenie Takeoutu z Pilota, gdy Board Manager nie zgłosi jego końca. Resetuje Board Managera i zaczyna następną Turę.
_Avoid_: next (w tym znaczeniu)

**Checkout**:
Rzut kończący leg zgodnie z regułą check-out gry. Też podpowiadana ścieżka, gdy lotki w turze mogą skończyć leg.
_Avoid_: finisz

**Mark** (w Cricket):
Jednostka trafienia w sektor Cricketa: single to 1, double 2, treble 3, 25 to 1, bullseye 2. Trzy zamykają sektor. W statystykach („Marks w Turze”, MPR, Best visit) liczą się tylko Marks, które zamknęły sektor albo dały punkty. W polskim UI: „marki”.
_Avoid_: znaczniki (w statystykach), punkty, podejście (zamiast Tury)

**White Horse**:
Tura w Cricket z trzema treble na trzech różnych numerach, w które strona (gracz albo drużyna) nie miała jeszcze żadnego Marka. Ma zawsze 9 Marks. Jest Momentem i statystyką ([STATYSTYKI.md](docs/STATYSTYKI.md#cricket-tury-według-marks-i-white-horse)).
_Avoid_: biały koń

**Setup**:
Podpowiadane lotki, gdy w tej turze nie da się zrobić Checkoutu: ustawiają wynik pod Checkout w następnej turze. Pokazujemy go od 220 w dół ([UI.md](docs/UI.md#checkout-i-setup)).
_Avoid_: ustawka, leave

**Skład**:
Gracze wybrani w Nowym meczu, w kolejności wybierania. W UI „Lineup”: tyle miejsc, ilu graczy bierze gra, z licznikiem „2 / 8” ([UI.md](docs/UI.md#start-i-koniec-meczu)). Kolejność rzutów ustala dopiero „Who throws first”.
_Avoid_: roster (w UI), drużyna

**Gry imprezowe**:
Grupa „Party” w wyborze gry: Gotcha, Snakes and Ladders, Tic-Tac-Toe, Glass, Closest, Halve-It, Survivor. Gry dla osób, które nie grają w darta: celność pomaga mało, a pudło nie jest karą ([GRY.md](docs/GRY.md#wspólne-zasady)). W polskim UI „Imprezowe”.
_Avoid_: party games, gry towarzyskie

**Pudło = los**:
Zasada Snakes and Ladders i Glass: pudło daje wynik losowany z ziarna w logu (1–6 pól w Snakes, chlust 5–30 ml w Glass), więc Undo i Poprawka odtwarzają to samo. Kafelek lotki pokazuje kostkę z wynikiem, w Glass kropelkę.
_Avoid_: rzut kostką (w UI). W kodzie wynik pudła to `luck`.

**Przejęcie pola**:
W Tic-Tac-Toe double albo treble w pole rywala zamienia jego znak na znak rzucającej drużyny. W angielskim UI „Stolen”, Moment „Square stolen”.
_Avoid_: kradzież, steal (w polskim tekście)

**Przelanie**:
W Glass lotka, po której woda we wspólnej szklance przekracza jej ukrytą pojemność. Rzucający traci życie, a gra nalewa nową szklankę. W angielskim UI „Overflow”, Moment „Overflow”.
_Avoid_: wylanie, bust (w Glass)

**Strefa**:
W Halve-It cel rundy: zestaw pól tarczy, np. górna połowa, parzyste, duże single. Tura bez trafienia w strefę dzieli wynik gracza przez 2. W angielskim UI cel ma własną nazwę („Top half”), Moment „Halved”.
_Avoid_: sektor (strefa obejmuje wiele sektorów)

**Wycinek**:
W Survivor kawałek tarczy z sąsiednich numerów, który w danej rundzie należy do jednego gracza. Trafienie we własny wycinek daje punkty, w cudzy zabiera je właścicielowi. W angielskim UI „Your numbers”, Moment „Sabotage”.
_Avoid_: sektor gracza, terytorium

**Match mode**:
Ustawienie X01: mecz do N wygranych legów albo setów. Wyłączony oznacza, że po każdym legu gracze decydują, czy grać dalej.
_Avoid_: tryb meczu (w UI)

**Wycofanie z meczu**:
Pilot usuwa gracza z meczu w toku: gracz zostaje wyszarzony z dopiskiem „Left” i nie rzuca do końca meczu. W UI „Remove from match”, w minigierkach „Remove player”.
_Avoid_: kick, wyrzucenie, pauza

**Wycofanie z legu**:
W X01 gracz nie rzuca do końca bieżącego legu („Back next leg”) i wraca w następnym. W UI „Remove from leg”.
_Avoid_: kick, wyrzucenie, pauza

**Bull-off**:
Rzut w bulla rozstrzygający, kto zaczyna mecz. Wariant „kto bliżej bulla” (Closest) albo zasady PDC. Wybierany w kroku Players Nowego meczu, w kartach „Who throws first” (**Random / Closest / PDC**) razem z losową kolejnością: „Random” to dawne „Off” (bez bull-offu, kolejność losuje Nowy mecz przy starcie).
_Avoid_: losowanie

**Szybka gra**:
Zapisana gra z opcjami w trzech slotach osobno dla solo i dla 2+ graczy, wspólnych dla wszystkich urządzeń. **Bez UI od 2026-11-27**: kafle Quick start i edycja zniknęły z Nowego meczu (gra najpierw), serwer dalej trzyma sloty (`quickGames`, `setQuickGame`).
_Avoid_: preset, ulubiona gra, skrót

**Zając / ogar**:
Role w Hare and Hounds: zając ucieka po obwodzie tarczy od 20, ogar startuje kilka sektorów za nim i go goni. W UI „Hare” i „Hound”.
_Avoid_: lis, fox, uciekający, goniący

**Przewaga**:
Liczba sektorów, o którą ogar startuje za zającem w Hare and Hounds. W UI „Head start”.
_Avoid_: handicap, gap (w UI „Gap” to bieżący dystans w trakcie gry)

**Odpadnięcie** (w Bob's 27):
Stan gracza, którego wynik spadł do 0 lub niżej po zakończonej Turze: kolejka go pomija, a w rankingu stoi za tymi, którzy doszli do końca rundy bull (później odpadł, wyżej). W UI „Out at D5”, a karta Tury mówi „OUT”. Inne niż wycofanie z meczu: odpadnięty może wygrać versus, gdy odpadli wszyscy, wycofany nigdy. W Killerze, Knockoucie i Higher or Lower mówi się o eliminacji (życia), tu o odpadnięciu (wynik), ale to ten sam Wyzwalacz „Player eliminated”.
_Avoid_: bust (bust to X01, 121 i Catch 40)

**Gra wspólna**:
Kilku graczy rzuca na zmianę na jeden wspólny wynik, bez rywalizacji. W UI: Co-op.
_Avoid_: team, drużyna (to [Drużyna](#drużyna) z meczu drużynowego)

**Drużyna**:
Gracze, którzy w meczu X01 albo Cricketa mają jeden wspólny wynik i rywalizują z innymi drużynami. Każdy rzuca własne Tury, a drużyny przeplatają się w kolejce. W meczu są 2–4 drużyny, razem najwyżej 8 graczy, drużyny mogą mieć różną liczbę graczy (w 2v1 solista rzuca każdą Turę swojej drużyny). Zasady: [DRUZYNY.md](docs/DRUZYNY.md). W UI „Team”. Nie mylić z Rekordem składu z Gry wspólnej, który w UI też mówi „Team best”.
_Avoid_: para, side, skład (w tym znaczeniu)

**Rekord biura**:
Najlepszy wynik wariantu minigierki w biurze. Pokazuje go Ekran rekordu przed grą, lobby (na kiosku najnowszy rekord i lista „All records”, stuknięcie otwiera „Record attempt”; na telefonie kafelki wszystkich, stuknięcie otwiera „New match” z tym wariantem) i tabele na `/stats`.
_Avoid_: high score, top score

**Rekord osobisty**:
Najlepszy wynik gracza w wariancie minigierki. W UI: „PB” (Panel rekordu, modal rekordów, Ekran rekordu) i „NEW PERSONAL BEST”. Goście go nie mają.
_Avoid_: personal record, high score

**Rekord składu**:
Najlepszy wynik dokładnie tego składu gry wspólnej w wariancie: zbiór zarejestrowanych graczy, kolejność bez znaczenia, gracz wycofany z meczu nie należy do składu. W UI: „Team” i „Team best” (plakietka, modal, Ekran rekordu) oraz „NEW TEAM BEST”. To jedyne miejsce, gdzie gra wspólna mówi w UI „team” (grilling 2026-11-23).
_Avoid_: rekord drużyny, team record

**Record attempt**:
Okno w lobby kiosku po „Beat it” na najnowszym rekordzie albo po stuknięciu rekordu w „All records”: pokazuje rekord do pobicia i pozwala wybrać graczy (solo 1, gra wspólna 2 lub więcej, bez Gościa), a „Start” uruchamia mecz z opcjami meczu rekordu, bez Setupu.
_Avoid_: challenge, quick start

**Pościg**:
Dwie szare linie na kafelku rekordu (telefon) z 2. i 3. miejscem w okrągłej plakietce („2 Bob 28”, „3 Cy 31”), czyli to, co trzeba jeszcze pobić po rekordziście. Miejsce liczy osoby (co-op: składy), nie wyniki. W UI bez nazwy.

**Gracz miesiąca**:
Gracz z najwyższym Average X01 w bieżącym miesiącu, od 3 meczów. Zanim ktoś je zagra, kafel w lobby pokazuje zwycięzcę poprzedniego miesiąca. W UI „Player of the month”, a na `/stats` „Form of the month”.
_Avoid_: ranking, MVP

**Ekran rekordu**:
Kilkusekundowy ekran przed startem gry z podium biura (trzy najlepsze wyniki) dla wybranego wariantu gry, a pod nim rekordami osobistymi graczy spoza podium albo rekordem składu.
_Avoid_: intro, splash

**Panel rekordu**:
Wiersz w lewej kolumnie Ekranu wyników gry z rekordem: wynik tej gry, PB gracza, który rzuca (albo Team), i Rekord biura z imieniem rekordzisty. Stuknięcie otwiera modal rekordów. Zastąpił plakietki, chipy i chorągiewki (2026-12-04).
_Avoid_: plakietki rekordów, pigułki, record pills

**Kafelek gracza**:
Kafelek jednego gracza w prawej kolumnie Ekranu wyników: awatar, imię, wynik, komórki gry i pasek postępu. Od 5 graczy jednoliniowy, z kluczową wartością gry zamiast komórek.
_Avoid_: wiersz listy (nazwa sprzed 2026-12-04), karta gracza

**Pasek podejścia**:
Rząd prostokątów, po jednym na lotkę podejścia w 121 i Catch 40, z przerwami między Turami: zużyte ciemne, bieżąca pomarańczowa, wolne z obrysem. Nie mylić z Segmentem Pierścienia numerów.
_Avoid_: segmenty, kropki lotek

**Oś celów**:
Pozioma linia celów wzdłuż dolnej krawędzi sceny 121 i Catch 40: cele za graczem, bieżący i następne, w 121 z flagami Best i PB. Zastąpiła drabinkę (2026-12-04); od 2026-12-07 pozioma zamiast pionowej.
_Avoid_: drabinka, ladder, taśma

**Szkielet podsumowania**:
Cztery miejsca, które każda gra wypełnia w Podsumowaniu meczu, zawsze w tej kolejności (profil ma pierwsze trzy, a lotki w „Fun facts”): **Wynik** (główna liczba gry), **Skuteczność** (procent albo średnia, z licznikami), **Najlepsza chwila** (najlepsze pojedyncze osiągnięcie meczu, w profilu maksimum z Okna) i **Objętość** (lotki albo Tury). W UI bez nagłówków ([STATYSTYKI.md](docs/STATYSTYKI.md#stats-v3-podsumowanie-i-profil-wszystkich-gier)).
_Avoid_: sekcje, grupy (grupy Scoring / Finishing / Results to Compare)

**Wkład**:
Liczby jednego gracza w Grze wspólnej, pokazane w Podsumowaniu meczu pod liczbami składu: tylko to, co rzucił sam (lotki, zamknięte checkouty, trafienia). Do profilu Gracza z gry wspólnej trafia tylko Wkład.
_Avoid_: udział, statystyki gracza w co-op

**Poza zasięgiem**:
Stan rekordu w Panelu rekordu w trakcie gry: gra nie może już tego rekordu pobić (remis nie bije), więc pole szarzeje z przekreśloną liczbą.
_Avoid_: przegrany rekord, out

## Gracze i statystyki

**Gracz**:
Zarejestrowany profil ze stałym ID i unikalnym imieniem, zakładany przed meczem. Tylko Graczom zbieramy statystyki.
_Avoid_: konto, użytkownik

**Gość**:
Uczestnik meczu dodany tylko na ten mecz, bez profilu i bez statystyk.
_Avoid_: anonim, tymczasowy gracz

**Log zdarzeń**:
Lista zdarzeń bieżącego meczu (rzuty, poprawki, undo, takeouty), z której silnik gry wylicza stan. Po meczu kompaktowany do obowiązujących lotek.
_Avoid_: historia (w tym znaczeniu), event store

**Okno**:
Zakres danych, z którego liczymy statystykę: czasowy (7 dni … all time) albo w legach (10, 100, all).
_Avoid_: okres, filtr

**Poprzednie Okno**:
Okno tuż przed wybranym, z którego liczymy strzałkę zmiany: okres tej samej długości przed oknem czasowym albo poprzednie 10 / 100 legów (minigierki: meczów). Nie istnieje dla „All time”, gdy wybrane Okno jest puste (nie ma w nim żadnego legu ani meczu) ani przy mniej niż 3 legach (meczach).
_Avoid_: okres bazowy, baseline

## Turnieje

**Turniej**:
Seria meczów 1 na 1 w X01 albo Cricketa z jednymi ustawieniami, w formacie Puchar albo Liga, z jednym zwycięzcą ([TURNIEJE.md](docs/TURNIEJE.md)). Może trwać kilka dni, a kilka turniejów może trwać jednocześnie.
_Avoid_: rozgrywki, event, zawody

**Puchar**:
Format turnieju z drabinką single elimination: przegrany odpada, zwycięzca finału wygrywa turniej. W UI „Bracket”.
_Avoid_: knockout (to minigierka Knockout), eliminacje, play-off

**Liga**:
Format turnieju, w którym każdy gra z każdym raz, a o zwycięstwie decyduje tabela. W UI „League”.
_Avoid_: round robin, grupa

**Gotowy mecz**:
Mecz turniejowy, w którym znani są obaj gracze, a wyniku jeszcze nie ma. Lobby pokazuje gotowe mecze ze wszystkich aktywnych turniejów.
_Avoid_: kolejka, następny mecz

**Wolny los**:
Miejsce w 1. rundzie Pucharu bez przeciwnika, gdy liczba uczestników nie jest potęgą 2. Daje automatyczny awans i nie jest meczem. W UI „Bye”.
_Avoid_: pauza, puste miejsce

**Walkower**:
Wynik meczu turniejowego bez gry, gdy jeden z graczy wycofał się z turnieju. W Lidze liczy się jako wygrana z legami 0:0. Nie trafia do statystyk.
_Avoid_: forfeit (w dokumentacji), techniczna przegrana

## Efekty

**Wyzwalacz**:
Zdarzenie gry, na które można podpiąć efekt: lotka, suma tury, kombinacja, bust, checkout, wygrany leg itd. Listę definiuje kod gry.
_Avoid_: trigger (w dokumentach), event

**Reguła**:
Jeden lub więcej Wyzwalaczy z przypisanym dźwiękiem i presetem ledów, wyklikana na stronie „Effects”. Naraz gra jedna Reguła, ta o najwyższym priorytecie.
_Avoid_: efekt (w tym znaczeniu), akcja

**Moment**:
Chwila w grze, na którą może coś zagrać: dźwięk, ledy albo jedno i drugie, z siłą (S, M, L, XL) i charakterem (neutralny, dobry, zły, zabawny). Każda Reguła bazowa to jeden Moment; mapa Momentów jest w [MAPA.md](docs/MAPA.md).
_Avoid_: akcja, event

**Biblioteka dźwięków**:
Wspólna lista wgranych plików dźwiękowych i Dźwięków wbudowanych, z której Reguły wybierają dźwięki.
_Avoid_: sound pack, paczka

**Dźwięk wbudowany**:
Dźwięk syntezowany w kiosku (marimba, dzwonki, kalimba), bez pliku, w kodzie. W UI „Built-in”. Nie da się go usunąć ani przemianować, tylko ściszyć.
_Avoid_: default sound, preset dźwięku

**Reguła bazowa**:
Reguła z listy w kodzie, zawsze obecna w `effects.json`, z Dźwiękiem wbudowanym jako domyślnym. Da się ją wyłączyć i nadpisać, a „Reset to default” przywraca definicję. W UI „Built-in rule”.
_Avoid_: default, szablon, reguła systemowa

**Caller**:
Głos sędziego w X01: „game on”, wynik tury, „no score”, „you require” i game shot. Zaszyty w kodzie, z nagraniami w `assets/caller/`; da się go tylko włączyć lub wyłączyć i ściszyć.
_Avoid_: lektor, sędzia (w UI)

**Stan bazowy**:
Preset ledów świecący między efektami: lobby, mecz w toku, takeout, tarcza offline.
_Avoid_: idle
