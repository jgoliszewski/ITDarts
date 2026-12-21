# ITDarts: UI i UX (etap 2)

Postanowienia z grillingu z 2026-10-25 ([#1](https://github.com/jgoliszewski/ITDarts/issues/1)). Pojęcia są zdefiniowane w [GLOSSARY.md](../GLOSSARY.md), a wizja systemu w [WIZJA.md](WIZJA.md).

Makiety: [ITDarts UI mockups](https://claude.ai/artifact/Bt8RmLqWv9733tb2nLkPQK) (canvas z 11 ekranami; poprawka lotki i tarcza są klikalne).

Wzorce podpatrzone w Scolii (wynik i poprawka lotki), HomeDarts (minimalizm), Autodarts (setup X01) i tools-for-autodarts (takeout na cały ekran).

## Ekrany i tryby

- **Domyślnie** wszystko działa na dotykowym laptopie przy tarczy. Laptop jest jednocześnie Ekranem wyników i Pilotem, a przyciski Pilota są ostatnim wierszem prawej kolumny (od 2026-11-16, wcześniej pasek pod wynikiem).
- **Tryb wynika z tego, kto ma Pilota.** Gdy telefon przejmie Pilota, laptop sam staje się czystym Ekranem wyników bez przycisków, a „Take control” zostaje w menu. Nie ma osobnego przełącznika trybów.
- **Laptop nie reklamuje telefonu** (od 2026-11-16): używamy tylko dotykowego laptopa, więc Ekran wyników nie ma QR, przycisku QR ani tekstów „on the pilot”. Telefon dalej może przejąć Pilota po wpisaniu adresu, a nakładkę QR może wywołać telefon-Pilot („Show QR”).
- **Telefon obsługuje wszystko.** Główny ekran może nie być dotykowy, więc każda akcja jest dostępna z Pilota na telefonie.
- **Jeden responsywny widok Pilota** dla laptopa i telefonu, projektowany najpierw pod telefon i dotyk.
- **Duży ekran** (od 2026-12-09, decyzja użytkownika): Players (`/stats`), `/effects` i menu rosną razem z ekranem jak przy zoomie przeglądarki, do 125%. Przyciski, tekst, karty i odstępy rosną w tych samych proporcjach. Na laptopie przy tarczy obsługuje się je z bliska, dotykiem, więc wystarczy umiarkowane powiększenie. Lista Players zajmuje całą szerokość ekranu. Szczegóły są w [DESIGN.md](../DESIGN.md).
- **Przejęcie Pilota** jest natychmiastowe, bez potwierdzenia. Poprzedni Pilot dostaje komunikat, kto przejął, i ten sam przycisk, żeby odebrać. Nazwę urządzenia (telefon, laptop) wyliczamy z przeglądarki.
- **Komunikaty (toasty)** na Ekranie wyników stoją pod nagłówkiem przy lewej krawędzi, nad hero, i nie wchodzą na prawą kolumnę ani wiersz przycisków (od 2026-11-16). Na telefonie i pozostałych ekranach są na dole pośrodku.

## Styl

- **Źródło tokenów:** [DESIGN.md](../DESIGN.md) (kolory, typografia, odstępy, promienie, ruch). Tu są decyzje produktowe, tam wartości; w kodzie tokeny są zmiennymi CSS w `:root` w `web/src/styles.css`.
- Ekrany aplikacji są po angielsku i domyślnie używają ciemnego Grafitu. Od 2026-12-03 każde urządzenie może przełączyć się na jasny Grafit w menu ([Menu Pilota](#menu-pilota)).
- Kolory ITBOOM: tło prawie czarne, karty w odcieniach szarości, pomarańcz `#F58224` jako jedyny akcent (od 2026-11-18 według zasady „pomarańcz = teraz i główne”). Oznacza **aktywnego gracza** (wiersz, hero), **główną akcję**, **sumę Tury** (karta Tury, „THIS TURN” w hero, telefon) oraz na `/stats` główną metrykę, #1 w rekordach i zaznaczony kafelek gry. Poza tym pomarańcz zostaje tylko tam, gdzie oznacza rekord albo punkt odniesienia: „read as T20” w Poprawce (audyt A#12), Ekran rekordu, chorągiewka „Best” na drabince 121, plakietki „Best” w hero i plakietka „NEW RECORD”. Po review brancha (2026-11-18) zeszły do neutralnych kolorów: kicker „READY FOR THE NEXT ONE” i wynik zwycięzcy ostatniego meczu w lobby i na telefonie (biały), zaznaczona pozycja Dropdown na `/stats` i w Compare (jak zaznaczony segment: białe tło, czarny tekst), How to play (kicker i nagłówki szare, wybrana opcja jak zaznaczony segment) i numery kolejności rzucania w Setup (szare). Na pomarańczowym tle tekst jest czarny, bo biały ma za słaby kontrast.
- **Kafelki lotek** (D1, od 2026-11-18): w grach liczonych punktami neutralne (szare tło, jasny tekst, pomarańcz tylko dla sumy Tury): X01 oraz 121, Random Checkouts, Gotcha, Knockout, Free throw i Higher or Lower. Lotka, która nic nie dała (w 121 i podobnych, w X01 przy double in przed otwierającym double), jest wygaszona. W grach liczonych trafieniami (ATC, Full Board, Cricket, Killer, Shanghai, Bob's 27, Football) zielone przy trafieniu i czerwone przy pudle. W Bullseye według punktów lotki: zielone dla zysku, czerwone dla −1, wygaszone dla 0. Telefon koloruje tak samo jak Ekran wyników (`dartTone` w `web/src/match.ts`).
- Kolory stanów: zielony dla „Ready” i trafienia, bursztynowy dla takeoutu, czerwony dla bustu, pudła, życia i restartu.
- **Kolory per gracz** tylko w podsumowaniu meczu i Compare ([Podsumowanie meczu](#podsumowanie-meczu)). Gdzie indziej ich nie ma. Wyjątkiem są mecze drużynowe: drużyna ma kolor swojego miejsca ([DRUZYNY.md](DRUZYNY.md)).
- **Popupy bez przewijania.** Jeśli okno jest za duże, skalujemy całą jego powierzchnię, razem z treścią i akcjami.
- **Dane na `/stats` bez pomarańczu** (D3, od 2026-11-18): linia wykresu i paski double są w kolorze drugiego poziomu tekstu, a obie liczby head-to-head w kolorze tekstu.
- Czcionki: Barlow Condensed dla liczb, Inter dla reszty. Obie dołączone lokalnie, bo aplikacja działa offline.
- **Dotyk przed myszą** (od 2026-11-18): reakcją na stuknięcie jest stan wciśnięcia (lekkie zmniejszenie, wiersze graczy przygaszone), a nie hover. Hover działa tylko przy myszy (`(hover: hover) and (pointer: fine)`).
- **Długie imiona** (od 2026-11-18) nie wychodzą poza swoje pole: w Summary nagłówki kolumn i tytuł zwycięzcy łamią się w środku słowa, karta gracza na `/stats` zawija imię, nagłówek profilu, nagłówek ekranu na telefonie i Players kończą się wielokropkiem (pełne imię w dymku), plakietka imienia na linii heatmapy pokazuje najwyżej 11 znaków z wielokropkiem, a w grach z sercami imię w hero kończy się przed sercami.
- **Cele dotykowe i tekst:** każdy element do stukania ma co najmniej 44 × 44 px, także na kiosku przy 1280×720 (od 2026-11-27 także chipy graczy w Nowym meczu). Tekst na kiosku nie schodzi poniżej 16 px. Wspólne przyciski i pola mają zaokrąglenie Soft 14 px.

### Język

Postanowienia z grillingu z 2026-12-07 ([#17](https://github.com/jgoliszewski/ITDarts/issues/17)). Technika: [ADR 0006](adr/0006-angielski-tekst-kluczem-slownika.md).

- **Dwa języki:** angielski (domyślny) i polski. Jeden język dla całej aplikacji: wartość leży na serwerze w `settings`, idzie w stanie do wszystkich urządzeń i zostaje po restarcie. Zdania składane przez silniki gier serwer wysyła już w tym języku.
- **Przełącznik:** wiersz „Language” (English | Polski) w menu obok Theme ([Menu Pilota](#menu-pilota)). Zmienia tylko Pilot, jak Sounds, Caller i LEDs. Działa od razu, także w trakcie meczu, bez potwierdzenia.
- **Zakres:** wszystko, co widzi gracz: kiosk, Pilot, Nowy mecz, Podsumowanie, `/stats`, `/effects`, How to play, toasty i błędy z serwera, nazwy Reguł bazowych i Dźwięków wbudowanych. Poza zakresem: katalog komponentów, symulator ledów, fake board i log zdarzeń w Panelu tarczy.
- **Zostaje po angielsku w polskiej wersji:**
  - nazwy gier (X01, Cricket, Around the Clock, Bob's 27, Hare and Hounds…);
  - żargon: bust, checkout, double out, leg, set, bull, treble, takeout, Co-op, Versus, PB, Caller;
  - skróty lotek (T20, D16, S5);
  - Caller (głos i nagrania bez zmian);
  - dane wpisane przez ludzi: imiona, nazwy własnych Reguł i dźwięków, nazwa Reguły bazowej zmieniona ręcznie.
- **Polskie nazwy:** Tura (Visit), Przejmij sterowanie (Take control), Skład (Lineup), Gość (Guest), Nowy mecz, Rewanż (Rematch), Próba rekordu (Record attempt), Rekord (Best), Rekord składu (Team best), Wycofany (Left), Zając, Ogar, Przewaga (Head start), Dystans (Gap), „Odpadł na D5”, Gracze, Efekty, Statystyki, Reguły, Dźwięki, Ledy, Trening (Practice), „Kto zaczyna: Losowo / Bliżej bulla / PDC”, Jak grać, Zgłoś błąd. Pełna lista to `games/pl.ts`.
- **Forma:** tryb rozkazujący w 2. osobie („Wybierz graczy”), bez „proszę”. Bez form zależnych od płci („Anna wygrywa”, nie „wygrała”).
- **Odmiana:** trzy polskie formy (1 gracz, 2 gracze, 5 graczy) przez jedną funkcję na `Intl.PluralRules`; każda liczba z rzeczownikiem przez nią przechodzi.
- **Daty i liczby:** daty po polsku („4 gru”), ułamki z kropką w obu językach (52.3), jak w PDC i Autodarts.
- **Długość tekstów:** gdy polski tekst się nie mieści, najpierw go skracamy; układ zmieniamy dopiero, gdy skrócić się nie da. Sprawdzamy zrzutami wszystkich ekranów po polsku na `dev:shot` przy 1280×720, 1920×1080 i 390 px; katalog (Screens) dostaje przełącznik języka.
- **Zgłoszenia błędów** zapisują język UI z chwili zgłoszenia.
- **Dokumenty** cytują angielskie napisy UI jako nazwy kanoniczne; polskich odpowiedników nie dopisujemy.
- **Nowy tekst:** po angielsku w `t()`, polski w `games/pl.ts` w tym samym commicie (reguła w CLAUDE.md).

### Ikony gier

Postanowienia z grillingu z 2026-10-30, żeby gry dało się szybciej rozpoznać wzrokiem.

- **Styl:** liniowe, jak reszta ikon aplikacji (siatka 24, kreska w kolorze tekstu), jedna na grę, w `web/src/components/GameIcon.tsx`. Bez emoji, bo różnie wyglądają na Windowsie, Androidzie i iOS.
- **Symbole:**

  | Gra | Symbol |
  |---|---|
  | X01 | tarcza z celownikiem |
  | ATC | okrągła strzałka wokół bulla |
  | Full Board | tarcza w ćwiartkach z ptaszkiem |
  | 121 | drabinka |
  | Random Checkouts | kostka do gry |
  | Cricket | X w kółku |
  | Killer | czaszka |
  | Higher or Lower | strzałki góra i dół |
  | Shanghai | trzy rosnące słupki |
  | Gotcha | strzałka zawracająca na zero |
  | Knockout | serce |
  | Football | piłka |
  | Bullseye | strzałka w tarczy |
  | Free throw | lotka w locie |
  | Hare and Hounds | dwie kropki goniące się po okręgu |
  | Catch 40 | stoper |
  | Bob's 27 | moneta z plusem i minusem |
  | Snakes and Ladders | drabina i wąż obok |
  | Tic-Tac-Toe | siatka z X i kółkiem |

- **Kafelek gry w setupie:** ikona jest tłem w prawym dolnym rogu, 96 px, ucięta krawędzią o około 1/6. Mocniejsze ucięcie (1/4 i 1/2) odrzuciliśmy, bo ikony przestawały być rozpoznawalne. Ikony bez ucięcia (80 px) też, bo przy niskim kafelku wchodziła pod opis. Na zwykłym kafelku jest szara (`#3A3A40`), a na zaznaczonym przyciemnia pomarańcz. Tekst leży nad nią.
- **Kafelek kompaktowy** (poniżej 1100 px, od 2026-11-18, patrz [Start i koniec meczu](#start-i-koniec-meczu)): bez opisu, ikona 64 px w rogu, też ucięta krawędzią i szara, a na zaznaczonym przyciemnia pomarańcz.
- **Małe ikony:** przed nazwą gry na chipach wyboru gry na `/stats` i w nagłówku Ekranu wyników, w kolorze tekstu obok. Pomarańcz zostaje tylko dla stanu „zaznaczone i aktywne”.
- **Bez ikon:** na karcie ostatniego meczu w lobby i w „How to play”, bo tam nazwa gry stoi dużym tekstem.

## Ruch UI

Od 2026-11-18, z przeróbki UI ([DESIGN.md](../DESIGN.md#ruch) ma tokeny, czasy i krzywe). Ruch jest subtelny (150–250 ms, ease-out) i służy do potwierdzenia dotyku albo pokazania, skąd coś przyszło. Nie opóźnia odczytu wyniku.

- **Animujemy zmiany stanu:**
  - dialogi i nakładki z kartą (menu Pilota, Panel tarczy, Record attempt, How to play na TV, bull-off, okno rekordów, QR): wejście przez przezroczystość i powiększenie karty z 96 %, wyjście krótsze (karta maleje do 98 %);
  - sheety od krawędzi: arkusz Poprawki na telefonie od dołu;
  - zakładki, segmenty, chipy, przełączniki i listy rozwijane;
  - toasty: na Ekranie wyników z góry, na telefonie z dołu;
  - przejścia ekranów: krótki crossfade około 200 ms wszędzie (decyzja użytkownika), też między `/stats` i `/effects`;
  - stan wciśnięcia przycisków i wierszy.
- **Wyjścia są krótsze niż wejścia** i animują się przy każdym oknie i nakładce (od 2026-12-02 także How to play na TV, bull-off, okno rekordów, QR na dużym ekranie i edytor reguły na `/effects`; przez `Presence`, który trzyma okno do końca wyjścia). Potwierdzenie w panelu tarczy zamyka się od razu.
- **Czego nie animujemy:** liczb wyniku (wynik, średnie, suma Tury), kafelków lotek, wejścia karty Tury, zmiany aktywnego gracza, hoverów, list na `/stats`, Players i w podsumowaniu, rozwijania grup, banerów ostrzegawczych ani zmiany Okna na `/stats`. Wyjątek to oś celów w 121 i Catch 40 ([GRY.md](GRY.md#121)).
- **Klawiatura i fokus:** każde okno zaczyna fokus na pierwszej bezpiecznej akcji (menu na „How to play”, wycofanie gracza na „Cancel”), Esc zamyka najwyższe okno i oddaje fokus przyciskowi, który je otworzył. Lista rozwijana (np. wybór gracza w Compare) i zakładki Poprawki obsługują strzałki, Home i End.
- **Ustawienie systemowe.** Od 2026-12-01 animacje interfejsu i [Momenty](EFEKTY.md#animacje-na-ekranie-wyników) działają także przy `prefers-reduced-motion: reduce`.

## Ekran wyników

Od 2026-12-04 wszystkie gry mają jeden układ w trzech kolumnach ([ADR 0005](adr/0005-jeden-ekran-gry-w-trzech-kolumnach.md), makieta `.scratch/game-screens/mockup.html`). Opis wcześniejszych układów jest w historii tego pliku.

- **Trzy kolumny** (420 u, reszta, 520 u):
  - po lewej karta gracza, który rzuca;
  - w środku scena gry i pod nią pasek lotek;
  - po prawej kafelki graczy, a pod nimi przyciski Pilota.
  - Cricket od 6 graczy ma szerszą prawą kolumnę (150 u plus 140 u na gracza), żeby siatka się mieściła. Przy 7 i 8 graczach kolumna zostaje tak szeroka jak przy 6 (990 u), a kolumny graczy się zwężają, bo inaczej środek z tarczą znika (przy 8 zostałoby 118 u; zmiana przy wdrożeniu 2026-12-04).
- **Dwa szablony środka:**
  - **tarcza:** ATC, Full Board, Shanghai, Football, Bullseye, Free throw, Cricket, Killer, Bob's 27 i Hare and Hounds (`hasBoard`), [niżej](#ekran-wyników-dla-gier-z-tarczą);
  - **liczby:** X01, 121, Catch 40, Random Checkouts, Gotcha, Knockout i Higher or Lower.
  - Gry, których makieta nie pokazała, mapujemy na najbliższy wzór (X01 dla gier na punkty, 121 dla podejść) i poprawiamy dopiero przy graniu.
- **Lewa kolumna**, od góry:
  - imię (64 u) z belką;
  - dodatki gry: kropki setów i legów (X01) albo serca (121, Knockout, Killer);
  - etykieta wersalikami (pomarańczowa, gdy mówi o celu, np. „Left of 124”) i duża liczba (280 u; 220 u, gdy pod nią stoi panel rekordu albo liczba ma 3 cyfry, bo 280 u nie mieści się w karcie);
  - **panel rekordu**, tylko w grach z rekordem ([Rekordy w trakcie gry](#rekordy-w-trakcie-gry));
  - **statystyki gracza z tego meczu** w siatce o dwóch kolumnach, do 6 liczb. To te same liczby co w podsumowaniu, tylko takie, jakie widok gry już ma. Zastępują kartę „THIS MATCH” i karty statystyk X01.
- **Pasek lotek** pod sceną: cztery pola po 128 u:
  - **„This turn”:** sama liczba, wyśrodkowana, pomarańczowa (szara przy 0, czerwona przy buście), bez jednostki („hit”, „mark”);
  - trzy kafelki lotek (duże pole i mała wartość, kolory jak w [Styl](#styl)), wolne miejsce z „+ Add”.
  - W grach z tarczą pasek stoi pod kartą tarczy, nie w niej.
- **Kafelek gracza A** (do 4 graczy), kafelki dzielą kolumnę po równo:
  - w górnym wierszu awatar (64 u), imię (do 40 u) i wynik (do 140 u), rozmiary rosną z wysokością kafelka i nic nie jest ucinane;
  - pod nimi **komórki gry**: etykieta wersalikami nad wartością, oddzielone pionowymi liniami;
  - na dole zaokrąglony **pasek postępu**, w każdej grze (od 2026-12-04, wcześniej tylko ATC, Full Board, Football i Hare and Hounds).
  - Aktywny gracz ma pomarańczowy kafelek.
- **Komórki gry w kafelku A:**
  - X01: Sets (kropki) | Legs (kropki) | Avg;
  - 121: Target | Lives (serca) | Checkouts;
  - Catch 40: Target | Checkouts;
  - ATC: Done („6 / 21”) | Darts;
  - Gotcha i Higher or Lower przy „First to” powyżej 1: najpierw Points (kropki wygranych gier, jak Legs w X01), potem Left albo Lives (serca); przy First to 1 samo Left albo Lives (od 2026-12-10);
  - Cricket zostaje przy siatce znaczników.
- **Od 5 graczy** każdy gracz ma jeden wiersz: awatar, imię, kluczowa wartość gry i wynik, a na dole cienki pasek. Kluczowa wartość:
  - X01: „S” i kropki setów, „L” i kropki legów;
  - 121: serca;
  - Catch 40: „Target 66”;
  - Gotcha i Higher or Lower przy „First to” powyżej 1: „P” i kropki wygranych gier (w Higher or Lower przed sercami);
  - ATC: bez wartości.
  - Te progi (do 4, od 5) obowiązują we wszystkich grach. Zastępują rozmiary 1–3, 4–5 i 6+.
- **Pasek postępu:**
  - X01: zdobyte punkty legu (start minus reszta);
  - 121: cel względem rekordu biura;
  - Catch 40 i ATC: rozegrane cele z liczby celów gry;
  - pozostałe gry zostają przy swoich miarach z [niżej](#ekran-wyników-dla-gier-z-tarczą).
- **Serca** (od 2026-12-04): wszędzie pełne. Kontury z 2026-10-30 były z daleka nieczytelne.
  - Kolory serc, które są: `#FF4D5E` na ciemnym tle i `#B5122B` na pomarańczowym kafelku aktywnego gracza.
  - Kolory straconych serc: `#FFFFFF24` i `#0000002E`.
  - W lewej kolumnie serca są większe niż w kafelku. W tekstach (lista, telefon) znak ♥.
- **Kropki setów i legów:** sety też są kropkami (od 2026-12-04; wcześniej liczba setów obok średniej). W pomarańczowym kafelku niewygrany leg jest jaśniejszą kropką.
- **Środek X01:**
  - na górze [blok trasy](#checkout-i-setup): Checkout, a pod nim druga trasa „or T15 · D18”, gdy tabela ją ma, albo Setup;
  - **druga trasa** (od 2026-12-04): 77 wyników z tabeli „Alternate” William Hill i tabeli z Münster, wybranych przez użytkownika (`.scratch/checkout-table/picks.json`), tylko przy double out i tylko, gdy główna trasa jest pełna, a lotek wystarcza. Zapis z rozdzieloną lotką: „T19 10/6 D16/D18” znaczy „po 10 rzucaj D16, po 6 rzucaj D18”;
  - poniżej wizyty tego legu jako słupki (340 u wysokości) z wynikiem i resztą po wizycie.
- **Checkout** pokazujemy, gdy da się skończyć leg lotkami, które zostały w turze. Gdy się nie da, a wynik jest najwyżej 220, pokazujemy Setup ([Checkout i Setup](#checkout-i-setup)).
  - Przy double out trasy są z tabeli checkoutów PDC (41–170). Dopóki lotki trafiają w zaplanowaną trasę, podpowiedź ją kontynuuje (130: T20, dalej „T20 · D5”, a nie trasa z tabeli dla 70). Po zejściu z planu bierze trasę z tabeli dla nowego wyniku, jeśli mieści się w lotkach, które zostały.
  - Resztę (mniej lotek niż trasa z tabeli, wyniki do 40, single i master out) liczy optymalna strategia: każda lotka minimalizuje oczekiwaną liczbę lotek do końca legu przy modelu pudeł dobrego klubowego gracza (40% w treble i double; `games/x01/checkout.ts`, za Kohler 1982 i Haugh & Wang 2022). Bust cofa wynik do początku tury, więc strategia go unika.
  - Lotki rzucone przed otwierającym double są wygaszone (`x01Dead`), a „+ Add” jest nieaktywne po Buście.
- **Środek 121 i Catch 40:**
  - na górze [blok trasy](#checkout-i-setup), ten sam co w X01, bez drugiej trasy;
  - **Pasek podejścia:** liczba nad rzędem prostokątów, jeden na lotkę (48 u, obrys 3 u), z przerwą między Turami i podpisem „Visit N” pod każdą Turą. Podpis bieżącej Tury jest pomarańczowy.
    - Liczba: „Darts left 7” w 121 i „Checkout now 2 pts” w Catch 40.
    - Kolory: zużyta lotka ma ciemne pole `#1C1C1F` i tekst `#4A4A50`, bez przekreślenia; bieżąca pomarańczowa; wolna tylko z obrysem.
    - W Catch 40 prostokąty pokazują punkty, które da checkout tą lotką.
    - Prostokątów jest 9 albo 12 (121 z 3 albo 4 Turami) i 6 (Catch 40).
  - **pozioma oś celów** (200 u) wzdłuż dolnej krawędzi karty, równe kolumny: kółko na linii, pod nim cel, niżej punkty (Catch 40) i flagi jedna pod drugą. Od 2026-12-07 pozioma zamiast pionowej przy prawej krawędzi, bo pionowa zabierała blokowi trasy 240 u szerokości i checkouty wychodziły za małe; blok trasy ma teraz całą szerokość karty, jak w X01.
    - 121: ostatni zaliczony cel (na starcie 120 na zielono, żeby oś zaczynała się od lewej krawędzi, a nie od pustej kolumny), bieżący i 5 następnych, z flagami PB i Best (flaga dalszego rekordu wisi na ostatniej kolumnie ze strzałką „→”);
    - Catch 40: rozegrane cele z punktami, bieżący i 2 następne.
    - Po zmianie celu kolumny przesuwają się o jedną w lewo, stara wychodzi z lewej, nowa wchodzi z prawej, a tekst się przenika (600 ms, `cubic-bezier(0.65, 0, 0.35, 1)`). Undo i Poprawka cofają bez animacji.
- **Pozostałe gry z liczbami** (Random Checkouts, Gotcha, Knockout, Higher or Lower) dostają ten sam układ: duża liczba i statystyki po lewej, ich dotychczasowa treść hero w środku, pasek lotek pod nią, kafelki po prawej. Knockout i Killer mają serca jak 121.
- **Cricket:** do 4 graczy (zwykle gramy maksymalnie w czterech) kolumny mają imiona, a gdy któreś się nie mieści (np. „Aleksandra” przy 3 graczach z tarczą w hero), wszystkie kolumny dostają awatar (od 2026-11-27, [Awatary graczy](#awatary-graczy)). Od 5 graczy (od 2026-11-18, przy 8 graczach imiona się nie mieściły) kolumna ma numer miejsca, awatar (inicjały unikalne, gość: pierwsza litera i numer, np. „G2”) i wynik, a w lewej kolumnie, pod wynikiem, stoi legenda „numer, awatar → imię” z aktywnym graczem w pomarańczu.
- **Nagłówek:** gra i ustawienia, status tarczy, ikona tarczy (u Pilota) i menu. Przykłady: „X01 · 501 · Double out · First to 2 sets · Sets of 3 legs”, „121 · 4 visits · Refill lives”. Bez przycisku QR (od 2026-11-16). Status gotowej tarczy to samo „Ready” (od 2026-11-18), na kiosku i na telefonie.
- **Bust:** czerwone „BUST” w polu „This turn” paska lotek. Wynik wraca do stanu sprzed tury.
- **Efekty:** Ekran wyników ma warstwę na nakładki z animacjami. Animacje, dźwięki, ledy i caller są opisane w [EFEKTY.md](EFEKTY.md).

### Checkout i Setup

Blok trasy (od 2026-12-04) stoi na górze środka w X01, 121, Catch 40 i Random Checkouts. Zastępuje „To the finish zone N” i wygaszanie trasy z 2026-12-01. Makieta, w której wybieraliśmy ruch, leży w `.scratch/checkout-anim/` (poza gitem).

- **Układ:** etykieta wersalikami („Checkout”, „Setup”, „Checked out”, „Bust”), pod nią lotki tekstem rozdzielone „·”, a niżej mniejszy wiersz: druga trasa „or …” albo przy Setupie samo „leaves **N**”, bez checkoutu tego N (od 2026-12-04).
- **Jeden rozmiar** dla 1, 2 i 3 lotek, liczony z szerokości bloku (`18cqw`, najwyżej 150 u), tak żeby zmieściła się najszersza trasa „T20 · T20 · D20”. Dolny wiersz ma `10cqw` (najwyżej 84 u), bo najszerszy jest „or T20 · T20 · D20”. Pusty blok trzyma wysokość.
- **Setup:** lotki ustawiające wynik pod checkout w następnej turze, gdy lotki z tej tury nie kończą legu.
  - Pokazujemy go od 220 w dół. Wyżej blok jest pusty, bo żaden checkout nie przekracza 180, a 220 da się ustawić jedną turą.
  - Trasę liczy ta sama optymalna strategia co checkouty (`hintLines` w `games/x01/checkout.ts`), np. 61 jedną lotką: T11, zostaje 28. Setup nigdy nie zostawia wyniku, którego nie da się skończyć.
  - Tylko gdy gra ma następną turę: w X01 i Random Checkouts zawsze, w 121 i Catch 40 tylko przed ostatnią turą podejścia.
  - Etykieta szara, lotki w `--soft`, liczba po „leaves” pomarańczowa.
  - Bez osobnej opcji. W Random Checkouts Setup chowa się razem z checkoutem, gdy „Hints” są wyłączone.
- **Kolory w trakcie tury:**
  - trafiona lotka z trasy zostaje na miejscu i robi się zielona, a reszta trasy stoi dalej;
  - checkout: lotki trasy, w które trafiono, zielone, etykieta „Checked out” zielona;
  - bust: trasa zostaje i robi się czerwona, etykieta „Bust” czerwona, do następnej tury.
- **Ruch** jest jeden dla każdej zmiany: lotka, która się zmienia, przewraca się jak klapka tablicy odlotów (wychodzi w dół, 130 ms, wchodzi z góry, 170 ms, kolejne lotki co 60 ms). Tak samo zmieniają się etykieta i dolny wiersz.
  - Pudło w zaplanowaną lotkę: ta lotka mignie na czerwono (150 ms), zanim trasa się przewróci. Nie miga, gdy tura zaczęła się bez trasy (powyżej 220).
  - Lotki, którymi stara i nowa trasa się kończą (zwykle double), zostają na miejscu i tylko się przesuwają.
  - Koniec tury bez checkoutu: wszystkie lotki się przewracają i blok zostaje pusty. Nowa tura: nowa trasa wchodzi tym samym ruchem.
  - Trafienie i checkout dają krótkie powiększenie lotki (320 ms), bust potrząsa wierszem (300 ms).
  - Undo oddaje lotkę trasie: wraca na swoje miejsce, a wcześniejsze trafienia zostają zielone.
  - Przy „reduce motion” zmiany są natychmiastowe.
- **Kod:** co pokazać i dlaczego się zmieniło liczy czysta funkcja `nextRoute` (`web/src/components/route.ts`), a ruch robi `RouteAnimator` (`routeAnim.ts`, Web Animations API). Gra daje do widoku `checkout`, `setup` oraz `bust` i `checkout` wizyty.
- **Telefon** pokazuje jak dotąd tylko checkout, bez Setupu.

### Tarcza w hero

Od 2026-11-26 (gałąź `feat/board-targets`, plan, decyzje i makiety w `.scratch/cricket-board-vis/`). Model segmentów jest w `web/src/components/targets.ts`, rysunek w `HeroBoard.tsx`, a mapowanie gier na segmenty w `web/src/screens/boardTargets.ts`. Tarcza do wklikiwania lotek (telefon, laptop) to osobny `Dartboard`, a Heatmap i Test board używają `TargetBoard`, czyli tej samej tarczy bez celów (od 2026-12-02): pola w pełnych kolorach i szary pas z jasnymi numerami.

- **Pierścień numerów:** wokół tarczy biegnie pas z numerami 1–20, jeden **segment** na sektor. Cele i ich stan widać w pasie, a sama tarcza pokazuje tylko, w którą jej część trzeba trafić.
- **Anatomia segmentu:** numer pośrodku pasa i do 3 kresek stanu na jego wewnętrznej krawędzi (w Killer do 5, krótszych). Kreska pełna znaczy „jest”, pusta „jeszcze nie”: znacznik Cricketa, życie w Killer, S, D albo T sektora rundy w Shanghai trafione w tej Turze. Kreski idą łukiem wzdłuż pasa i obracają się razem z numerem.
- **Kolory segmentu** (jeden stan na segment):
  - **pomarańczowy:** cel, w który trzeba trafić teraz (numer i kreski ciemne);
  - **zielony** (ciemnozielony pas, zielony numer i kreski): zamknięty albo zaliczony przez gracza, który rzuca;
  - **czerwony:** własny double killera, bo trafienie go kosztuje życie (numer i kreski ciemne);
  - **szary:** poza grą;
  - **szary z ciemniejszym numerem:** zamknięty u wszystkich graczy (Cricket), a na tarczy jego klin jest zakreskowany;
  - **szary z jasnym numerem:** gra bez celu w sektorze (Free throw, Football z piłką w Doubles, gdzie celem jest cały ring double).
- **Ring celu tylko na tarczy:** gdy liczy się tylko część sektora (treble, double, duży single albo bullseye), ta część ma pomarańczowy obrys (czerwony dla własnego double killera). Gdy liczy się cały sektor, klin nie ma obrysu. Pas z numerami ringu nie powtarza.
- **Kolory pól** (od 2026-12-02): każda tarcza tylko do odczytu (hero, Test board, Heatmap) ma pełne kolory prawdziwej tarczy, jak tarcza do wklikiwania: grafit i krem w singlach, czerwień i zieleń w ringach (`BOARD_SINGLE`, `BOARD_RING` w `Dartboard.tsx`). Żadne pole nie jest przygaszone, także poza grą. O tym, co się liczy, mówią obrys ringu i pas z numerami. Numery w pasie mają 40 (35 przy znaczniku roli).
- **Poza grą:** klin zamknięty u wszystkich jest zakreskowany, a jego segment szary, więc „zamknięte u wszystkich” różni się od „poza grą”.
- **Bull:** pierścień wokół zewnętrznego bulla w kolorze stanu i z kreskami jak segment. Obrys stoi na bullseye, gdy liczy się tylko on (ATC w Doubles i Trebles, Football z Bull only), a w pozostałych przypadkach na zewnętrznym bullu.
- **Ciągi:** sąsiednie segmenty (kolejność jak na tarczy, 5 sąsiaduje z 20) w tym samym kolorze łączą się w jeden pas z cienkimi przegrodami, zaokrąglony tylko na końcach ciągu. Sąsiednie cele z tym samym ringiem i kolorem mają jeden ciągły obrys. W różnych kolorach się nie łączą: pas ma wtedy szerszą przerwę, a obrysy kończą się przed granicą (np. czerwony 10 obok pomarańczowego 9 w Killer). Cały pierścień w jednym stanie to jeden okrąg pasa, a obrys całego ringu to dwa okręgi (Football z piłką w Doubles).
- **Orientacja numerów:** każdy numer jest obrócony promieniście, górą cyfr na zewnątrz, jak na prawdziwej tarczy. Numery w dolnej części (od 11 i 6 w dół: 8, 16, 7, 19, 3, 17, 2, 15, 10) są obrócone o 180°, żeby dało się je czytać od dołu.
- **Kropki lotek** z bieżącej Tury: zielone przy trafieniu, czerwone przy pudle, w białej obwódce, w miejscu wbicia (bez coords na środku swojego pola). Numery leżą nad kropkami, żeby pudło na pierścieniu numerów żadnego nie zasłoniło. Tarcza nie ma animacji.
- **Stan na tarczy to stan gracza, który rzuca**, więc zmienia się z Turą: w Cricket zamknięte sektory i kreski, w Killer cele i życia, w ATC i Full Board zaliczone cele.
- **Znaczniki ról** (Hare and Hounds, od 2026-11-27, makieta `.scratch/hh-catch40/`): sektor, na którym stoi zając, ma pas w kolorze `--hare` (turkus gracza 2, `#16B2C9`), a sektor ogara w `--hound` (fiolet `#A78BFA`); oba z ciemnym numerem. Na wewnętrznej krawędzi pasa stoi **znacznik**: ciemne kółko z rysunkiem zająca albo ogara w kolorze roli, obrócone jak numer, a numer tego sektora odsuwa się na zewnątrz i maleje (35 zamiast 40). Cel rzucającego (pomarańczowy) wygrywa z kolorem roli, gdy ogar celuje w sektor zająca. Po złapaniu oba znaczniki stoją obok siebie na jednym sektorze, a celu nie ma. Ten sam znacznik (`RoleToken` w `HeroBoard.tsx`) stoi w lewej kolumnie przed nazwą roli i w wierszach listy. Model: stany `hare` i `hound` oraz pole `roles` w `BoardTargets` (`targets.ts`).

| Stan | Segment | Tarcza | Gry |
|---|---|---|---|
| Cel, dowolny ring | pomarańczowy | klin bez obrysu | ATC i Full Board w Any, Shanghai (sektor rundy), Bullseye i Football bez piłki (bull), Cricket (sektory w grze) |
| Cel, jeden ring | pomarańczowy | ten ring z pomarańczowym obrysem | ATC i Full Board w Doubles lub Trebles, Football Big singles, Killer (double), Bob's 27 (double sektora rundy, w rundzie bull sam bullseye) |
| Cel z kreskami | pomarańczowy z kreskami | jak wyżej | Cricket (znaczniki 0–2), Shanghai (S, D, T w tej Turze), Killer (życia rywala) |
| Zaliczony albo zamknięty przez ciebie | zielony | bez obrysu | ATC, Full Board, Cricket (3 znaczniki) |
| Własny double killera | czerwony, z kreskami własnych żyć | double z czerwonym obrysem | Killer, po statusie killera |
| Poza grą | szary | bez obrysu | każda gra: sektory bez celu, wyeliminowani w Killer |
| Zamknięty u wszystkich | szary z ciemniejszym numerem | klin zakreskowany | Cricket |
| Bez celu w sektorze | szary z jasnym numerem | Free throw: bez obrysu. Football z piłką w Doubles: pierścień double obrysowany dwoma okręgami | Free throw, Football |
| Tu stoi zając / ogar | turkusowy / fioletowy, ze znacznikiem roli | bez obrysu | Hare and Hounds |

### Ekran wyników dla gier z tarczą

Od 2026-11-26, dla ATC, Full Board, Shanghai, Football, Bullseye, Free throw, Cricket i Killer, od 2026-11-27 też Hare and Hounds (`hasBoard` w `web/src/screens/MiniBoard.tsx`). Rozmiary ustala `styles.css` (sekcja „games with a board”), a to, co stoi w lewej kolumnie i na liście, czysta logika w `web/src/screens/boardHero.ts`.

- **Układ** jak w każdej grze ([Ekran wyników](#ekran-wyników), od 2026-12-04): lewa kolumna 420 u, karta tarczy w środku z paskiem lotek pod kartą, kafelki graczy po prawej. Tarcza maleje razem z kartą (Cricket od 6 graczy ma szerszą prawą kolumnę).
- **Lewa kolumna** (hero): imię, w Killer pod nim serca (pięć serc nie wypchnie imienia), kicker z dużą liczbą (240 u, od 5 znaków 120 u), notka, w Cricket od 5 graczy legenda „numer → imię”, w grach z rekordem panel rekordu, a **na dole statystyki gracza z tego meczu** w siatce o dwóch kolumnach: te same liczby co w podsumowaniu, tylko takie, jakie widok gry już ma. Statystyki dotyczą gracza, który rzuca:
  - ATC: Hit rate, Per target (lotki są w panelu rekordu, od 2026-12-04). Full Board: Darts, Hit rate, Per sector. W Co-op „per” liczy lotki drużyny;
  - Shanghai: Darts, Hit rate, Shanghais. Bob's 27: Darts i Hit rate (hero z „Round 5 / 21 · D5”, wynikiem do czterech cyfr w mniejszej czcionce i notką „+20 this visit” albo „−10 · missed visit”). Free throw: Average, Darts, Highest visit;
  - Cricket: Marks i Darts (solo tylko Marks, bo lotki są dużą liczbą). Killer: Lives taken i Rivals left. Football: To win (ile goli brakuje);
  - Bullseye bez kafelków: widok gry nie ma nic poza punktami;
  - Hare and Hounds: Darts i Hit rate, a nad nimi pod imieniem rola ze znacznikiem („HARE” turkusem, „HOUND” fioletem) i kicker „Gap” nad dystansem jako dużą liczbą.
- **Kicker i notka** zostają tylko tam, gdzie tarcza ich nie powie: „Target” (ATC), „Sectors” (Full Board), „Round N / M” i punkty („61 points · 12 this visit”, Shanghai), „Goals” i kto ma piłkę (Football), „Points” i zasady punktacji (Bullseye), „This visit” i „Visit N of M” (Free throw), „Killer” albo „Your double” (Killer). Cricket nie ma kickera „Points” (liczba to zawsze punkty, a nagłówek siatki je powtarza), a jego MPR jest notką; solo Cricket ma kicker „Darts”.
- **Usunięte teksty** (tarcza pokazuje to samo): „Hit a rival double” i „Hit your double to become a killer” w Killer, „· doubles score” i „· hit the bull” w Football, kicker „Points” w Cricket. „⚽ Your ball”, „Ball in the centre” i „Bob has the ball” zostają, bo tarcza nie mówi, kto ma piłkę. Postęp i lotki ATC wróciły 2026-12-04: lotki w panelu rekordu, a „Done 6 / 21” i „Darts” w kafelkach.
- **Karta tarczy** (środek): tarcza tak duża, jak pozwala karta, bez plakietek rekordów w rogu (od 2026-12-04 rekord jest w panelu w lewej kolumnie).
- **Kafelki graczy** (prawa kolumna): kafelek A do 4 graczy i wiersz od 5, jak w każdej grze ([Ekran wyników](#ekran-wyników)). Pasek postępu: zaliczone cele z 21 (ATC), zaliczone sektory z 21 (Full Board), gole z celu gry (Football), cele zająca z 20 i trafienia ogara z jego drogi do zająca (Hare and Hounds, wynik „7 / 20” i „12 / 13” z mniejszym mianownikiem, kafelek ze znacznikiem roli), rundy z liczby rund (Shanghai, Bob's 27, Free throw), punkty z celu gry (Bullseye), rywale wyeliminowani (Killer). W Killer serca stoją w komórce, a killera oznacza czerwona plakietka „Killer”. Cricket ma zamiast kafelków siatkę znaczników.
- **Pod kafelkami tylko przyciski:** karty „THIS MATCH” nie ma, bo liczby są po lewej.

### Rekordy w trakcie gry

Od 2026-11-23, zasady w [GRY.md](GRY.md#rekordy-w-trakcie-gry), makieta w `.scratch/records-live/mockup.html`.

- **Panel rekordu** (od 2026-12-04, zastępuje plakietki w karcie tarczy, chipy Catch 40 i chorągiewki 121): w lewej kolumnie, nad statystykami, jeden niski wiersz bez tła z trzema polami rozdzielonymi pionowymi liniami. Każde pole ma ikonę na dwie linie, liczbę i podpis wersalikami:
  - wynik tej gry (ikona celu, biały, 56 u), podpis gry: „Darts” (ATC, Full Board, solo Cricket), „Points” (Catch 40, solo Shanghai, Bob's 27), „Cleared” (121, najwyższy zaliczony cel w tej grze, „–” przed pierwszym checkoutem);
  - PB gracza, który rzuca (ikona ludzika; w Co-op „Team”, gość bez pola);
  - rekord biura (puchar, pomarańczowy, podpis to imię rekordzisty).
  - Liczby 46 u, podpisy 15 u. Gracz trzymający rekord biura ma scalone pole „Best · PB”, brak rekordu to „–”, a poza zasięgiem (`RecordDef.bound`) PB i Best szarzeją z przekreśloną liczbą, jak wcześniej plakietki ([GRY.md](GRY.md#rekordy-w-trakcie-gry)).
  - Cały panel jest przyciskiem, który otwiera modal rekordów.
- **Flagi na osi 121:** wiersz celu z rekordem biura ma flagę „Best”, a z PB gracza (Co-op: „Team”) flagę „PB”. Pobity rekord jest zielony z ✓, póki jest w oknie osi.
- **Modal rekordów** (`RecordModal`): karta 1560 u na przyciemnionym tle, kicker „RECORDS” i nazwa wariantu, dwie kolumny. Lewa: wiersz „Office best” (pomarańczowy; scalony „Office best · PB” z obrysem), pod nim „PB” albo „Team best” z datą lub „First game”, przy kilku graczach sekcja „PB · this match” z mniejszymi wierszami (rzucający z obrysem i „THROWING”, gość „Guest”), dla gościa notka „Guests have no PB.”. Prawa: „Office top 5” (Co-op: „· teams”), #1 pomarańczowy, wiersz gracza lub składu z obrysem, poniżej top 5 pod „⋯” z miejscem. Zamyka X (72 u) i stuknięcie poza kartą; nowy mecz startuje bez modalu. Modal widzi tylko ekran, na którym go otwarto (kiosk albo laptop).
- **Ekran rekordu:** podium biura (od 2026-12-01, [GRY.md](GRY.md#rekordy-i-ekran-rekordu)) i pod nim te same pigułki w większej wersji (72 u, liczba 52 u, imię i data obok) tylko dla graczy spoza podium, od 5 pigułek w dwóch kolumnach po 64 u.
- **Nowy rekord** na karcie końca gry (od 2026-12-01): pomarańczowy pasek z pucharem przez całą górę karty, „New office record”, „New team best” albo „New personal best”, a pod nim imiona z nowym rekordem osobistym. Zastępuje plakietkę pod kafelkami.

## Tura i takeout

- **Takeout** kończy turę automatycznie. Lotki, których brakuje do trzech, wpadają jako Miss.
- **Karta tury** (z testów 2026-10-26): gdy Tura się skończy (trzecia lotka, bust, checkout, utrata życia), ekran nie przeskakuje dalej, tylko od razu pokazuje kartę tury. Przy krótszej Turze karta pojawia się z początkiem takeoutu.
  - Na środku karty stoją kolejno imię, duży wynik lub werdykt i trzy kafelki lotek. Komunikat o wyjęciu lotek mieści się na dole. Werdykt to „CHECKOUT”, „BUST” (czerwony) albo zdarzenie gry, np. „LIFE LOST”. Zwykła tura pokazuje sumę punktów w X01, 121 i Higher or Lower, liczbę marków w Cricket („4 MARKS”) lub liczbę trafień w innych minigrach liczonych trafieniami („2 HITS”).
  - Karta i inne nakładki nie nachodzą na wiersz przycisków w prawej kolumnie. Wiersz leży nad przyciemnieniem nakładki i zostaje klikalny („Takeout done”, „Next leg”, „Skip”, „Undo”). Karta bull-offu jest podniesiona o 48 u, żeby kończyła się nad przyciskami (od 2026-11-16, wcześniej nakładki kończyły się nad paskiem Pilota).
  - Po wyjęciu lotek karta płynnie znika. Kliknięcie w przyciemnienie chowa ją wcześniej do końca bieżącej tury, a przyciski dalej obsługują grę.
  - Lotki to duże kafelki jak na ekranie gry (od 2026-10-27, ze zgłoszenia o nieczytelnej karcie), z polem na górze (np. „S7”). W grach liczonych trafieniami (ATC, Full Board, Cricket, Killer, Shanghai, Bob's 27, Football) kafelek jest zielony przy trafieniu i czerwony przy pudle (od 2026-10-27). W grach punktowych kafelek jest neutralny, a lotka, która nic nie dała (121, Higher or Lower, Random Checkouts, Gotcha, Knockout, Free throw, X01 przed otwierającym double), jest wygaszona ([Styl](#styl), D1). Niedorzucone lotki to puste kafelki.
  - Bez kafelków ze stanem po Turze („Left”, „Target”, „Range” itd.) i bez notek gry pod lotkami (zdjęte 2026-11-01): nikt ich nie czytał, a hero pokazuje to samo po końcu takeoutu. Zostaje „Pull the darts” i pasek takeoutu.
  - Hero pod kartą trzyma stan z chwili końca Tury, np. w 121 nadal „Target 121”. Nowy cel, nowe życie i następny gracz pojawiają się dopiero po końcu takeoutu.
  - Checkout kończący leg X01 pokazuje od razu ekran końca legu, jak dotąd.
- W czasie takeoutu ekran jest przyszarzony. U dołu karty jest bursztynowy pasek „Removing darts” ze spinnerem i ostrzeżeniem, że rzuty przed „Ready” się nie liczą. Po przekroczeniu czasu oczekiwania pod nim pojawia się czerwony pasek z podpowiedzią „Board stuck? Tap Takeout done.”
- **Koniec takeoutu** (sam albo przez „Takeout done”) gra krótki dźwięk zmiany gracza (arpeggio marimby) i dopiero wtedy przełącza na następnego gracza. Dźwięk opisuje [EFEKTY.md](EFEKTY.md#wbudowane-dźwięki).
- **Zacięty takeout:** Board Manager czasem nie zgłasza końca takeoutu i wtedy nie widzi nowych rzutów. Pilot ma w czasie takeoutu główny przycisk „Takeout done”. Wywołuje on Reset na Board Managerze i przechodzi do następnej tury. Po około 15 s ekran podpowiada „Board stuck? Tap Takeout done.”
- **Przypadkowy takeout** (od 2026-12-03): ktoś po wyjęciu lotek znowu macha ręką przy tarczy, a system już przeszedł do następnego gracza. Gdy w Turze nie ma jeszcze lotek, stuknięcie obok karty na Ekranie wyników (Pilot) kończy takeout (`endTakeout`: Reset na Board Managerze), a ten sam gracz rzuca dalej. „Takeout done” w takiej Turze też nie przechodzi do następnego gracza. Z lotkami w Turze stuknięcie obok karty tylko ją chowa, jak dotąd.
- Lotki rzucone przed „Takeout done” nie istnieją dla systemu. Gracz dopisuje je przez „Add dart” albo rzuca jeszcze raz.

## Pilot w trakcie meczu

- **Przyciski:** na Ekranie wyników ostatni wiersz prawej kolumny, „Undo” (węższy) i główny przycisk, bez wskazówki. Trzeci przycisk („Reroll numbers” w Killer przed pierwszą lotką, „End match” po legu bez match mode) jest w wierszu nad nimi. Na telefonie pasek ze wskazówką, „Undo” (węższe, w proporcji 1 : 1,5 do głównego przycisku) i głównym przyciskiem; pasek jest przypięty do dołu z uwzględnieniem safe area. Główny przycisk to „Next player”, w czasie takeoutu „Takeout done”, a po legu bez match mode „Next leg”.
- **Telefon-Pilot** (od 2026-11-18, spójnie z Ekranem wyników):
  - sekcja Tury stoi tuż nad paskiem przycisków, a lista graczy u góry;
  - w Cricket zamiast listy graczy jest tabela znaczników z prawej kolumny Ekranu wyników (`CricketGrid`): kolumny graczy z punktami, sektory i znaczniki, rozciągnięta do sekcji Tury (od 2026-12-02, także u widza);
  - nagłówek Tury liczy się jak karta Tury na kiosku (`turnHead` w `web/src/match.ts`): suma w pomarańczu, czerwone „BUST”, werdykt Tury w jego kolorze (np. „LIFE LOST”), w grach liczonych trafieniami „1 hit” i „2 hits”, w Cricket marki, w Bullseye punkty ze znakiem. W 121 jest to suma Tury, a ile zostało do celu, widać w wierszu gracza;
  - kafelki lotek mają kolory z [Stylu](#styl) (D1);
  - wspólny wiersz gracza (`PlayerRow`) ma kropki legów i pomarańczowy stan aktywny jak na Ekranie wyników. Wycofany ma przygaszony tekst („Left”);
  - ekran ma wysokość `100dvh` i odstępy od wcięć ekranu (notch, pasek gestów).
- **Widz** (telefon bez kontroli): ten sam nagłówek Tury i lotki, status tarczy jako zwykły tekst w nagłówku (nie jest przyciskiem, bo widz nie ma Panelu tarczy), a linia „Pilot: …” stoi nad przyciskami, w treści.
- **Undo** cofa jedną lotkę. Gdy w turze nie ma lotek, cofa do poprzedniej tury z jej trzema lotkami.
- **Dodawanie i Poprawka lotki:** stuknięcie w kafelek otwiera okno. Na telefonie zakładka „Board” pokazuje tarczę, a „Nearby” i „All numbers” pokazują klawiaturę. Przy dodawaniu są „Numbers” i „Board”. Na dużym ekranie klawiatura stoi po lewej, a tarcza jest zawsze widoczna po prawej.
  - Strzałki ←/→ przełączają zakładki i przenoszą fokus, Home i End skaczą na pierwszą i ostatnią, a Tab ma jeden przystanek na zakładkach. **×**, stuknięcie w tło i Esc zamykają okno bez zapisywania rzutu.
  - „Nearby” to kolorowy wycinek trzech sąsiednich sektorów w wierszach Double, Single i Triple. Poprawiane pole ma grubszy pomarańczowy obrys. Pod wycinkiem są osobne, obramowane kafelki 25 i Bull.
  - „All numbers” i „Numbers” mają przełącznik Single/Double/Triple, liczby 1–20 oraz klawisze 25 i Bull. Wspólny czerwony „Miss” znajduje się na dole okna.
  - Zakładki i mnożnik przesuwają zaznaczenie jak „Match format”. Gdy zmienia się wysokość okna, kliknięcie dopasowuje ją płynnie.
  - Tarcza używa wersji Black z większymi pierścieniami i środkiem. Kropki w białym obrysie pokazują położenie lotek z Board Managera lub środek pola dla lotek wpisanych klawiaturą. Pomarańcz wskazuje poprawiane pole, numer i lotkę.
  - Wybór na tarczy zapisuje coords lotki w jednostkach Board Managera (1 = 170 mm). Dzięki temu Bullseye i Football w Big singles rozróżniają wewnętrzny i zewnętrzny singiel. Klawiatura zapisuje sam rzut, a obręcz tarczy pozwala wybrać Miss.
- Poprawić da się każdą lotkę w bieżącej turze, czyli przed takeoutem. Starsze tury tylko przez Undo.
- Wybór od razu podmienia rzut. Poprawiona lotka jest krótko podświetlona, także na Ekranie wyników.

## Wycofanie gracza

Z grillingu 2026-11-04. Pojęcia: Wycofanie z meczu i Wycofanie z legu ([GLOSSARY.md](../GLOSSARY.md)).

- **Gdzie:** tylko Pilot. Stuknięcie w wiersz gracza (lista na telefonie, lista na Ekranie wyników, gdy Pilotem jest laptop) otwiera okno na środku ekranu z imieniem (także na telefonie, decyzja z review 2026-11-04). Tytuł to „Remove Bob?”, a linia pod nim mówi, jakie są drogi: „Out for this leg only, or for the rest of the match.”, samo „Out for this leg only.” albo samo „Out for the rest of the match.” (`removeIntro` w `web/src/match.ts`). W X01 są w nim „Remove from leg” i czerwony „Remove from match”, w minigierkach sam „Remove player”, a z „Cancel” stoją w jednym rzędzie, równe na całą szerokość okna (poniżej 560 px jeden pod drugim, „Cancel” na dole). Każdy przycisk pyta o potwierdzenie („Remove Ann from the match?” albo „… from this leg?”, z opisem skutków i „Undo takes it back.”). Kto nie jest Pilotem, nic po stuknięciu nie dostaje.
- **Kiedy nie:** w trakcie bull-offu, i gdy w meczu (albo w legu) grałoby już tylko dwóch: wtedy jest „End match”, bez walkowera. Okno nie ma wtedy przycisków wycofania, ma tytuł „Can't remove Bob” (od 2026-11-18) i w linii powód (np. „Fewer than two players would be left: use End match”). Obok „Cancel” jest „End match”, który zamyka okno i otwiera zwykłe pytanie o koniec meczu. To samo okno jest na Ekranie wyników i na telefonie.
- **Wycofany z meczu:** zostaje na liście wyszarzony z „Left” i swoim wynikiem do tej chwili, kolejka go pomija do końca meczu, także w następnych legach i setach X01. Usunięty w trakcie swojej Tury kończy ją rzuconymi lotkami, gra idzie do następnego. Brakujących lotek nie dopisuje się jako pudła, więc średnia liczy tylko rzucone (decyzja z review 2026-11-04).
- **Wycofany z legu (X01):** wyszarzony z „Back next leg” do końca legu, leg liczy mu się jak przegrany. W następnym legu wraca na swoje miejsce w kolejności, także jako zaczynający, gdy wypada jego kolej.
- **Gry:** Killer, Knockout i Higher or Lower traktują wycofanego jak wyeliminowanego (z „Left” zamiast „Out”, bez Momentu), w Killerze jego numeru nikt już nie trafia, a runda Knockout w toku kończy się bez niego. W Cricketcie jego zamknięcia przestają blokować punkty, jego punkty zostają zamrożone. W Football piłka, którą miał, jest wolna. W Gotcha zerowania z lotek rzuconych przed wycofaniem zostają, a punkty wycofanego też. W Co-op drużyna gra dalej bez niego. W pozostałych grach jest po prostu pomijany.
- **Undo** cofa wycofanie, gdy to ostatnie zdarzenie. Wycofanie nie odpala Momentu, dźwięku ani ledów.
- **Statystyki:** lotki wycofanego z meczu liczą się do średnich i rekordów z Tur (X01), a jego wynik niedokończonej minigierki nie trafia do rekordów, ale mecz nie liczy mu się jako rozegrany, wygrany ani przegrany. W podsumowaniu stoi na końcu, wyszarzony z „Left”, bez miejsca. Rematch startuje bez niego. Wycofany z legu jest w meczu normalnie.

## Start i koniec meczu

- **Nowy mecz** to trzy kroki Pilota: **Game → Players → Options** (od 2026-11-27 najpierw gra; wcześniej Players → Game → Options, a przed 2026-11-27 jeden ekran z trzema kolumnami; plany i makiety w `.scratch/new-match-flow/` i `.scratch/game-first/`). Wygląd od 2026-12-03 z prototypu `?prototype=newmatch` (usunięty po wdrożeniu), wariant M1: Game i Options z M1, Players z M2. Części są w `web/src/components/SetupParts.tsx`, ekran w `web/src/screens/Setup.tsx`.
  - **Skala:** od 1100 px szerokości układ TV, projektowany w 1920×1080 i skalowany jednostką `u` jak Ekran wyników: tekst co najmniej 24 u (16 px przy 1280×720), przyciski 104 u. Strona się nie przewija; przy wielu graczach albo opcjach przewija się sama siatka graczy albo kolumna opcji.
  - **Nagłówek:** strzałka wstecz, „New match” i kroki jako pigułki z numerem: bieżący pomarańczowy, zaliczone zielone z ✓ i klikalne (tylko wstecz), dalsze wygaszone. Strzałka cofa o krok, a z Game zamyka Nowy mecz.
  - **Game:** po lewej gry jako pigułki (ikona i nazwa) w grupach Classic, Practice i Versus, po 3 w rzędzie. Po prawej podgląd wybranej gry: duża ikona, nazwa, liczba graczy („1–8 players”), grupa, opis, Goal i Win z `howTo` modułu, „How to play” i „Next · Players”. Stuknięcie w pigułkę zmienia tylko podgląd, dalej idzie się przyciskiem. Wybrana jest ostatnio grana gra.
  - **Players:** po lewej wszyscy zarejestrowani gracze jako duże kafle z awatarem, 4 w rzędzie (ostatnio grający pierwsi, potem reszta w kolejności listy), na końcu „+ Guest” (formularz gościa pod siatką, nowych graczy zakłada się tylko w „Players”). Kafel jest przełącznikiem: wybrany jest jasny, a znacznik ✓ w rogu wskakuje ze skali. Zaznaczony gracz, który stracił kafel (np. zarchiwizowany na innym urządzeniu), i dodany gość dostają własny kafel, żeby dało się ich zdjąć.
  - **Skład** (prawa kolumna, 640 u): tyle miejsc, ilu graczy bierze gra (Free throw 1, Hare and Hounds 2, X01 8), po 4 w rzędzie. Puste miejsca, których gra jeszcze potrzebuje, są pomarańczowe i przerywane, z „Needed”. Nad miejscami licznik „2 / 8” i podpowiedź (`lineupHint` w `web/src/match.ts`): „1 more needed”, „Up to 6 more”, „Full · tap a slot to free it”, „Solo · tap another player to swap”. Stuknięcie w zajęte miejsce zdejmuje gracza.
  - **Każdy gracz dodaje się tak samo, jednym stuknięciem.** Żart z Maćka (przytrzymanie kafla „Maciej”, 2026-12-15) usunięty 2026-12-21 na prośbę Maćka. Zakaz: żadnych opóźnień, przytrzymań ani innych utrudnień przy dodawaniu wybranego gracza (Nowy mecz, Nowy turniej, „Record attempt”), także „dla żartu” ([CLAUDE.md](../CLAUDE.md)).
  - **Limit graczy** (`tapPlayer` w `web/src/match.ts`): w grze dla jednej osoby stuknięcie innego gracza go podmienia. Przy pełnym składzie pozostałe kafle i „+ Guest” są przygaszone i nie da się ich dodać. Zmiana gry na taką dla mniejszej liczby graczy zostawia pierwszych wybranych.
  - **Who throws first** pod kaflami graczy (od 2026-12-15, wcześniej pod składem, gdzie po dojściu drużyn spychało „Next” poza ekran): trzy karty **Random / Closest / PDC** obok siebie, na telefonie pod składem i jedna pod drugą, zawsze z ikoną i zdaniem opisu; jasne zaznaczenie przesuwa się do stukniętej karty (strzałki też je przesuwają). Poniżej 2 graczy karty są tylko przygaszone, a nad nimi stoi „With 2 or more players”, więc nic nie zmienia wysokości. Karty są tylko dla gry z bull-offem (`hasBullOff`). Wybór jest zapamiętany lokalnie, jak opcje gier (`itdarts.bullOff`). **Random** to dotychczasowa wartość „Off” (bez zmiany modelu i serwera): Nowy mecz tasuje graczy (Fisher–Yates, `throwOrder` i `shuffled` w `web/src/match.ts`) tuż przed `startMatch`, więc kolejność klikania nie ma znaczenia. **Closest** i **PDC** zostawiają kolejność klikania, a serwer losuje kolejność rzutów w bull-offie. Rematch przy Random przesuwa kolejność o jednego, jak dotąd (`rematchSetup`). Nowy mecz wkłada bull-off do opcji gry, która go ma (`withBullOff` w `games/quick.ts`), a Free throw dostaje opcje bez niego.
  - **„Next · Options”** stoi na dole prawej kolumny, zawsze na ekranie: skład ma całą wysokość nad nim i w razie potrzeby przewija się sam. Gdy skład nie pasuje do gry, przycisk jest nieaktywny i zamiast tekstu podaje powód: „Pick players” przy 0 graczach, w innym razie „Solo only”, „2 players” albo „2+ players” (`lineupBlock` i `whyNot` w `web/src/match.ts`).
  - **Options:** po lewej (560 u) pomarańczowy kafel gry (nazwa, opis, znak wodny ikony, „How to play”), a pod nim ten sam skład co w Players (miejsca w siatce po 4, stuknięcie zdejmuje gracza), a przy drużynach ich pigułki. Przełącznik „Teams” i „Shuffle teams” są tylko w Players, a kafel gry przy drużynach nie ma opisu, żeby cztery drużyny się zmieściły. Po prawej opcje w dwóch kolumnach: etykieta, zdanie opisu z `info` modułu gry i przełącznik z przesuwanym zaznaczeniem (`SegmentedControl`). X01: Start score | Match mode, Check-out | Check-in, Max rounds; Match mode trzyma w tym samym polu stepper „Legs (Sets) to win the match”, a przy Sets też „Legs to win a set”, a przy Off zdanie „After each leg you choose: next leg or end the match.”. Random Checkouts ma Range na całą szerokość (presety i pola Min, Max). Opcje dla 2+ graczy (Mode w Cricket, Co-op) są tylko przy 2+ graczach, a przy solo stoi linia „Solo: Mode appears with 2 or more players.”. Na dole „Back”, podsumowanie gry i opcji, bez graczy, bo skład stoi po lewej („X01 · 501 · Double out · First to 3 legs · Closest throws first”, od 2026-12-03) i przycisk startu.
  - **Gra z góry** (kafel rekordu na telefonie): Nowy mecz otwiera się na Players, z krokiem Game zaliczonym i klikalnym. Okno „Record attempt” na kiosku bez zmian.
  - **Przycisk startu** mówi, co wystartuje (od 2026-11-18): „Start · Killer · 2 players” (`startLabel` w `web/src/match.ts`, przy jednym graczu „1 player”). Gdy start jest zablokowany (np. trwa mecz), powód stoi w samym przycisku, w kolorach przycisku nieaktywnego.
  - **Telefon i okna poniżej 1100 px:** te same 3 kroki w jednej kolumnie. Game: pigułki po 2 w rzędzie, a podgląd gry (bez opisu i Goal/Win) z „How to play” i „Next · Players” przypięty na dole. Players: kafle po 3 w rzędzie, skład w jednym rzędzie 8 miejsc bez imion, „Who throws first” i przypięty na dole „Next · Options”. Options: kafel gry, skład, opcje jedna pod drugą, „Back” i start przypięte na dole. W nagłówku kroki są samymi numerami poza bieżącym.
- **Quick start zniknął z UI** (2026-11-27): kafle slotów, ołówek (edycja Game → Options z „Save quick game”) i „Remove” zostały usunięte z Nowego meczu. Serwer zostaje bez zmian: sloty `quickGames` w tabeli `settings` i komenda `setQuickGame` (pamiętają się do ewentualnego powrotu), a `games/quick.ts` trzyma `withBullOff`, `hasBullOff` i resztę (`slotLabel`, `fitsSet` itd.). Historia: pierwotny opis w git (commity z 2026-11-27 na gałęzi `jgoliszewskiitboom/new-match-flow`).
- **Opcje X01:**
  - start score: 201, 301 albo 501 (od 2026-10-27 zamiast 701);
  - check-in i check-out (w kolejności Single, Double, Master; domyślnie Double);
  - match mode: Off, Legs lub Sets, z „First to N”;
  - Max rounds ([Limit Tur](#limit-tur)): Off, 10, 15 albo 20, domyślnie Off (od 2026-12-07);
  - kolejność rzucania (bull-off): Random (dawne „Off”), Closest albo PDC, od 2026-11-27 wybierana w kroku Players, jedna dla wszystkich gier, nie jest opcją X01.
- **Gracze i goście:** opisani w [STATYSTYKI.md](STATYSTYKI.md).
- **Wspólny wygląd kart** (od 2026-11-01): koniec legu, koniec meczu i Ekran rekordu mają duży napis nad zwycięzcą, duże imię i duże kafelki z liczbami. Pod kafelkami nie ma linijek tekstu („Legs so far”, „Next leg starts after the takeout”, „The summary opens from the pilot”, „Game on in a moment”): co dalej, mówią przyciski Pilota.
  - Od 2026-12-01 Ekran wyników i telefon używają jednej karty wyniku (`ResultCard`). Telefon pokazuje te same kafelki co Ekran wyników, zamiast jednej linijki „D16 · 15 darts · avg 60.1”. Undo na telefonie pojawia się tylko wtedy, gdy da się cofnąć, więc znika z Ekranu rekordu, jak na Ekranie wyników.
- **Koniec legu:** ekran ze zwycięzcą, checkoutem, liczbą lotek i średnią z legu. Leg rozstrzygnięty [Limitem Tur](#limit-tur) ma zamiast kafelka Checkout kafelek „Won on: Rounds”.
  - W match mode trzyma się do końca takeoutu, potem następny leg startuje sam. Po legu rozstrzygniętym Limitem Tur nie ma czego wyjmować, więc następny leg startuje pierwsza lotka albo „Next leg” ([Limit Tur](#limit-tur)).
  - Bez match mode czeka na „Next leg” albo „End match”.
- **Koniec meczu:** karta wygranej („WINNER” we wszystkich grach, w minigierkach też „SHARED WIN” albo „GAME OVER”; od 2026-11-01 zamiast „MATCH WON” w X01) pokazuje zwycięzcę i kafelki: w X01 legi, średnią i checkout, w minigierkach wynik gry i liczby zwycięzcy z podsumowania. Status tarczy w nagłówku to wtedy „Game over” w każdej grze. Karta ma na Pilocie jeden przycisk „Summary”, który zapisuje mecz i otwiera [podsumowanie](#podsumowanie-meczu). „End match” ze „Save to stats” i zwykłe zakończenie po legu bez match mode też prowadzą do podsumowania, „Discard” prosto do lobby.

## Podsumowanie meczu

Postanowienia z grillingu z 2026-10-28 (zgłoszenia: heatmapa, porównanie graczy, distance walked).

- **Wygląd** (od 2026-12-02): na dużym ekranie nagłówek, karty i kolumny jak na Ekranie wyników. Lewa karta to wynik i porównanie (tabela na całą szerokość karty), prawa kolumna to karta z heatmapą, a pod nią przyciski Pilota jak w meczu: „New match” i „Rematch” w wierszu, a pod nimi na całą szerokość główny, pomarańczowy „Back to lobby” (od 2026-12-04, tak samo w telefonie). Telefon ma nagłówek Pilota (gra, status tarczy, menu). Kicker „WINNER” jest zielony, a zwycięzca pomarańczowy, jak na karcie końca meczu; „MATCH ENDED” i „GAME OVER” są szare z białym tytułem.
- **Skala na TV** (od 2026-11-18): na dużym ekranie podsumowanie jest w jednostkach `u` jak Ekran wyników (wartości 44 u, etykiety 24 u, imiona 28 u), więc czyta się je z oche i mieści się bez przewijania od 1280×720 do 1920×1080 (pomiar przy 2 i 4 graczach i w Free throw solo). Przy 3 i więcej graczach etykieta statystyki stoi w wierszu, a kolumny graczy obok niej.
- Pełny ekran zamiast lobby na dużym ekranie i w telefonach, aż Pilot wybierze „Rematch” (z bull-offem w opcjach zaczyna się od nowego bull-offu z wylosowaną kolejnością rzutów, bez bull-offu zaczyna następny w kolejności z setupu), „New match” albo „Back to lobby”. Bez kontroli widać podsumowanie bez przycisków. Serwer trzyma je w pamięci, restart wraca do lobby.
- Od góry:
  - nagłówek: „WINNER” i zwycięzca z wynikiem w legach albo setach, w minigrach wynik gry, a po przerwaniu „MATCH ENDED”;
  - porównanie w stylu Autodarts: przy dwóch graczach nazwa statystyki pośrodku, wartości po bokach, a pod nimi paski od środka na zewnątrz w kolorach graczy, długie według udziału w sumie (przy „lower” według odwrotności). Najlepsza wartość jest w pigułce koloru gracza. Przy 3–4 graczach każdy ma kolumnę z wartością i paskiem. Pasek rysuje się tylko wtedy, gdy są co najmniej dwie wartości do porównania. Szerokość jest ograniczona (560 px przy dwóch), żeby liczby były blisko siebie. X01: średnia, pierwsze 9, checkout %, Bust rate, najwyższa Tura, najwyższy checkout, najkrótszy leg, 60+, 80+, 100+ (liczby, nie %), lotki. Minigry: liczby z tego meczu w kolejności Szkieletu podsumowania, procent z licznikami małym drukiem ([STATYSTYKI.md](STATYSTYKI.md#podsumowanie-meczu));
  - w grze wspólnej nad porównaniem stoją kafelki z liczbami składu, a porównanie pokazuje Wkład graczy ([STATYSTYKI.md](STATYSTYKI.md#gra-wspólna));
  - w Random Checkouts sekcja „Checkouts” pod porównaniem: lista wylosowanych liczb ([GRY.md](GRY.md#random-checkouts)), imię zamykającego w jego kolorze. Na szerokim ekranie to lewa kolumna, która przewija się sama, więc długa lista nie wypycha heatmapy ani przycisków;
  - [heatmapa](#heatmapa) graczy z tego meczu.
- **Solo** (jeden Gracz albo Gość): bez porównania, więc liczby są kafelkami (na TV trzy w rzędzie), a heatmapa jest większa. Bez porównania z historią gracza.
- Goście mają pełną kolumnę i heatmapę, bo podsumowanie liczy się z meczu, a nie z historii.
- Na telefonie heatmapa jest pod porównaniem, a przyciski są przypięte na dole. Przy szerokości do 400 px „Rematch” zajmuje cały rząd, a dwa pozostałe przyciski stoją obok siebie.
- **Kolory graczy** według miejsca w meczu albo w porównaniu: 1 różowy, 2 turkusowy, 3 żółty, 4 zielony, dalej od nowa (D2, od 2026-11-18; gracz 3 był pomarańczowy i zlewał się z akcentem, tekst na kolorach graczy jest czarny). Profil gracza ich nie zapisuje. Kolory są w CSS jako `--p1…--p4`, a Compare czyta je stamtąd. Ten sam kolor ma awatar gracza w meczu i po meczu ([Awatary graczy](#awatary-graczy)).

## Turnieje

Puchar i Liga ([TURNIEJE.md](TURNIEJE.md#ekrany), makieta 2026-12-08 w `.scratch/tournaments/mockup.html`).

- **Wejście:** kafel „Tournaments” w Menu Pilota bez meczu i karta „Tournaments” w kolumnie startu lobby (`TournamentsCard` w `web/src/components/Home.tsx`). Karta stoi w miejscu „Game on?”, gdy trwa jakiś turniej: gotowe mecze z przyciskiem startu (para, runda, nazwa turnieju), „N ready” albo „All” prowadzi do listy turniejów, a na Pilocie „New” otwiera kreator. Duży ekran pokazuje pierwszy gotowy mecz, telefon wszystkie.
- **Strona turnieju** (`web/src/screens/tournament/`) działa jak Podsumowanie meczu: Pilot ją otwiera (`showTournament`) i zamyka, a do tego czasu widać ją na wszystkich ekranach. Mecz jej nie przykrywa, bo start meczu ją zamyka.
- **W meczu** nagłówek ma po opisie gry rundę i nazwę turnieju („501 · Semi-final · Office Cup”, `withTournament` w `web/src/match.ts`). Karta końca meczu i Podsumowanie mają pigułkę „G2 → Final” z tym, kto awansuje.
- **Podsumowanie meczu turniejowego** ma „Back to lobby”, „Back to tournament” i „Next match · Ania vs Bartek” (pierwszy gotowy mecz tego turnieju), bez Rematch i New match. Lobby po meczu turniejowym też nie ma Rematch (`lastMatch.tournament`), bo następny mecz wynika z drabinki albo tabeli.
- **Profil gracza** ma w linii pod imieniem „N tournaments won”, gdy wygrał choć jeden turniej.

## Heatmapa

- Tarcza jak wszystkie inne w aplikacji (ta z ATC i Full Board, od 2026-10-28). Plamki jak w Autodarts: pojedyncza lotka zielonożółta z niebieską poświatą, a nakładające się przechodzą w żółć i czerwień. Coords są przeliczane pierścień po pierścieniu na poszerzone pola tej tarczy.
- Rysuje tylko lotki z coords; lotki poprawione albo dopisane ręcznie po prostu nie występują. Bez żadnych coords zamiast tarczy jest „No positions recorded”. Lotek z bull-offu nie ma.
- **Dwóch graczy:** jedna tarcza z pionową linią, którą przeciąga się myszą, palcem albo uchwytem (od 2026-11-18 uchwyt ma 48 × 48 px). Na telefonie pionowy ruch palca po tarczy przewija stronę, a linię przesuwa dopiero ruch w bok o ponad 8 px, który jest większy niż ruch w pionie (`sidewaysDrag` w `web/src/components/interaction.ts`). Na lewo od linii są lotki pierwszego gracza, na prawo drugiego, a przy linii u góry wiszą ich imiona w ich kolorach. Przy 3–4 graczach nad tarczą, wyśrodkowane, są dwa pola wyboru, domyślnie dwaj pierwsi.
- **Jeden gracz** (solo, profil gracza): tarcza bez linii.
- **Cricket** nie ma heatmapy w profilu gracza ani w szczegółach meczu z historii, tylko w Podsumowaniu po meczu ([STATYSTYKI.md](STATYSTYKI.md#szczegóły-meczu-z-historii)).

## Lobby i QR

**Wygląd** od 2026-12-03 z prototypu `?prototype=home` (usunięty po wdrożeniu), wariant H1. Układ został (rekordy po lewej, kolumna startu po prawej), części są duże, w skali TV jak Nowy mecz (projekt w 1920×1080, jednostka `u`, tekst co najmniej 24 u). Części kolumny startu są w `web/src/components/Home.tsx` i służą też telefonowi; `.big` skaluje je do TV.

- Bez meczu Ekran wyników pokazuje lobby. Rekordy są główną treścią (grilling 2026-11-25, makieta wariant A w `.scratch/lobby-records/mockup.html`):
  - **po lewej** nad siatką „Office records” i „Tap one to beat it”, potem rekordy na stronach 4×2 (niżej), a pod nimi kropki, nazwy gier ze strony i link „All records →” do `/stats` (tabele wszystkich wariantów);
  - **po prawej kolumna startu (600 u):** „READY FOR THE NEXT ONE” albo „NO MATCH YET”, „Game on?”, **New match** (pomarańczowy, z plusem, bez poświaty), **Rematch** (awatary graczy, którzy zostają, najwyżej 4 i „+N”; „Rematch” i linia „501 · Ania vs Bartek”, od czterech graczy „501 · Ania, Bartek +2”, `rematchLine` w `web/src/match.ts`; ikona powtórki po prawej), **karta ostatniego meczu** i na dole dwa kafle: **Players** (stos awatarów i „8 players”, jedno wejście zamiast Players i Stats, [Players](#players)) i **Effects** (Sounds, Caller i LEDs jako ikony, pomarańczowe, gdy włączone; jedna linia: „All on”, „Sounds and caller on”, „Muted” albo „All off” (`effectsLine`)).
  - **Karta ostatniego meczu:** „Last match” i kiedy („6 h ago”), ikona gry z opisem meczu (X01 bez „X01 · ”, przerwany z „ended early”, od 3 graczy z „· 5 players”), potem wiersz na gracza: awatar, imię, pod nim średnia („avg 53.7”), „Winner” albo „Left”, i wynik po prawej (jednostka mała, np. „93 points”). Zwycięzcy są pierwsi i jaśni, reszta przygaszona, wycofany na końcu, szary. Solo liczy się jako wygrana. Na TV wiersze, które nie mieszczą się w kolumnie (niski ekran, baner obrotu tarczy, wielu graczy), znikają w całości, nie ucięte w połowie: zawijają się do drugiej, ukrytej kolumny (`flex-wrap` w `.home-last-rows`), stąd liczba graczy w linii gry. Pierwszy wiersz (zwycięzca) mieści się zawsze: wiersze mają minimalną wysokość jednego wiersza, więc kolumna oddaje miejsce niżej. Bez meczu karta mówi „The first match shows up here, with its winner and averages.”, a Rematch nie ma.
- **Kafelek rekordu:** opcje wariantu **bez nazwy gry**, łamane tylko na separatorze „ · ”, nigdy w środku segmentu jak „1–20” albo „Co-op” (nad nimi ikona i nazwa gry: „Any · Skips · Clockwise”, „Co-op”, „Solo · Random”; ATC z Order meczu rekordu), duża wartość z jednostką w pomarańczu, rekordzista z awatarem (skład co-op „Ewa & Tom” z awatarami obu) i pod linią **pościg**: 2. i 3. miejsce w dwóch wierszach na szaro, bez dat. Miejsce jest w okrągłej plakietce o stałej szerokości (2. srebrzysta, 3. stonowany brąz, ciemna cyfra o kontraście ponad 4,5:1, bez pomarańczu, który jest tylko dla wartości rekordu), żeby cyfra nie zlewała się z imieniem. Miejsce liczy osoby (co-op: składy), nie wyniki: jedna pozycja na gracza, jak Ekran rekordu (`Db.rankedRecords`), decyzja użytkownika 2026-11-25. Brak wyników na tych miejscach to brak wiersza, a gdy nikt nie goni, jest jeden szary wiersz „Nobody close yet”. Długie imię lub skład w wierszu kończy się wielokropkiem, a pełny tekst jest w `title`.
- **Które warianty i jak na stronach** (grilling 2026-11-26, makieta wariant H w `.scratch/lobby-groups/mockup.html`): **wszystkie** warianty z rekordem, bez limitu. Gry idą według liczby meczów z ostatnich 30 dni (suma jej wariantów), potem od zawsze, potem nazwy; warianty w grze tak samo, z etykietą na końcu (`Stats.lobbyTop()`). Od 2026-12-03 gry nie mają nagłówków nad grupą: każdy kafelek sam podaje ikonę i nazwę gry.
  - **Strona** to zawsze ta sama siatka 4×2, więc kafelek ma ten sam rozmiar na każdej stronie, także na stronie z małą grupą (puste miejsca zostają puste). Wyjątek: gdy rekordów jest łącznie 1–4 (jedna strona), kafelki rosną: 1 na całą stronę, 2 obok siebie albo 2×2 (gdy grupy się tak nie ułożą, np. 3 i 1 z dwóch gier, zostaje 4×2). Gra z 5–8 wariantami ma stronę dla siebie, a gra z ponad 8 dzieli się: pierwsze 8 na stronie „ATC”, reszta jako „ATC (cont.)” idzie dalej jak każda grupa: do 4 wariantów dopakowana first-fit, 5–8 na własnej stronie. Gry do 4 wariantów pakują się **first-fit** w rzędy po 4 kafelki (mniejsza grupa dopełnia pierwszy rząd z miejscem, bez dziur), dwa rzędy to strona. Strony dużych grup są pierwsze, kolejność gier jest więc przybliżona. Nic nie jest ucinane, strona nie przewija się nigdy (`recordPages` w `web/src/records.ts`).
  - **Pod siatką** są kropki stron (stuknięcie przełącza, cel 44 px; aktywna kropka rozszerza się i jaśnieje płynnie razem z ruchem strony), nazwy gier z bieżącej strony i „All records →”. Przy jednej stronie nie ma kropek, nazw, rotacji ani gestu.
  - **Gest:** przeciągnięcie w bok (pointer events, `touch-action: pan-y`). Do 10 px dotyk jest stuknięciem, potem oś się blokuje (poziom = strony, pion = nic), kafelek pod palcem traci stan wciśnięcia i nie dostaje kliknięcia, a strony idą za palcem 1:1 od miejsca blokady. Na krawędziach gumka `(o·d·0,55)/(d + 0,55·|o|)`, swipe nie zawija.
  - **Sprężyna zamiast czasu:** pasek stron porusza sprężyna krytycznie tłumiona na rAF (bez przestrzelenia, bez nowej zależności, tylko `transform`; krok `springStep`). Po puszczeniu startuje z prędkością palca, a cel to strona najbliższa punktowi, do którego zaniósłby pęd (`pozycja + v·0,998/(1−0,998)`, najwyżej o jedną stronę od startowej, `projectPage`). Szybki ruch leci więc na następną stronę nawet przy krótkim przeciągnięciu, a wraca tylko wolne, krótkie. Response 0,35 s po swipe i po kropce, 0,45 s w auto-rotacji.
  - **Przerywalność:** ruchomą stronę (auto-rotacja, dojazd po swipe) można złapać w każdej chwili, strony zatrzymują się tam, gdzie są (bez skoku), a śledzenie palca startuje z tej pozycji; puszczenie bez przeciągnięcia dojeżdża do najbliższej strony i nie otwiera kafelka.
  - **Auto-rotacja** co 10 s tym samym ruchem sprężyny, z ostatniej strony na pierwszą jednym przejściem (za ostatnią stoi kopia pierwszej, po dojechaniu pasek wraca na prawdziwą niepostrzeżenie). Stoi w trakcie przeciągania i przy otwartym „Record attempt”, a po każdej zmianie strony liczy 10 s od nowa. Lista odświeża się po zmianie ostatniego meczu; gdy bieżąca strona zniknie, widać ostatnią.
  - Gest, dokończenie ruchu po puszczeniu, pęd i auto-rotacja jadą sprężyną. Ruch jest poziomy, krótki i bez przestrzelenia.
- **Bez rekordów** jest jeden kafelek „No records yet · Play a minigame to set one” na całą stronę.
- **Stuknięcie w kafelek** (zmiana względem D6, tylko kiosk) nie otwiera Setupu, tylko okno **„Record attempt”** (wygląd od 2026-12-02, prototyp wariant F):
  - **Lewa strona** to panel rekordu (`--record-panel`: w ciemnym motywie grafit `--card2`, bo ciemnopomarańczowy był za ciężki; w jasnym jasnopomarańczowy `--accent-bg`): ikona i nazwa gry, opcje jako pigułki, podium biura (1.–3. miejsce, `RecordPodium` z Ekranu rekordu, mniejsze; wartość dzielona jak na kafelkach przez `splitValue`, więc „Target 121” to 121; drużyna co-op od 3 osób ma mniejsze, bardziej nachodzące na siebie awatary, najwyżej trzy kółka, ostatnie „+N”, także na Ekranie rekordu) i karta „Your team” (solo: „Challenger”). Karta zapełnia się awatarami w kolejności stuknięć, a obok jest jedna linia imion: do trzech „Ola, Ewa & Kuba”, od czterech „Ola, Ewa, Kuba +3” (`teamLine`). Karta ma stałą wysokość, więc wybieranie graczy nie przesuwa podium. Gdy skład się zgadza, karta dostaje pomarańczowy obrys.
  - **Prawa strona:** „Record attempt”, „Who's throwing?” i X, podpowiedź „Pick 1 player” albo „Pick 2 or more players” z licznikiem (zielona, gdy można startować), gracze jako kafelki z awatarem i imieniem (bez Gościa, bo gość nie ma PB i nie wchodzi do rekordów), „Cancel” i „Start attempt” przy dolnej krawędzi, z takim samym marginesem jak z boku. Napis na Start jest stały.
  - **Liczba graczy** (`attemptColumns`): do 8 graczy po 4 w rzędzie (mniej graczy to mniej rzędów, wolne miejsce zostaje nad przyciskami), 9–10 po 5, od 11 po 6 z mniejszymi kafelkami; okno ma wtedy tę samą wysokość. Od 19 graczy przybywa rzędów, a gdy okno się nie mieści, skaluje się całe.
  - **Ruch:** zaznaczony kafelek dostaje obrys i kolor awatara płynnie, a znaczek ✓ wskakuje ze skali 0,6. Nowy awatar w karcie drużyny wjeżdża z lewej. Szary Start przechodzi w pomarańczowy w 200 ms, jak każdy przycisk (`.btn` ma przejście tła i koloru).
  - **Solo** (ATC, Full Board, 121, Cricket, Shanghai bez co-op): dokładnie 1 gracz; stuknięcie innego zamienia wybór. **Co-op:** co najmniej 2, najwyżej tylu, ile pozwala gra (8); przy pełnym składzie pozostałe kafelki są przygaszone. Reguła jest w `web/src/records.ts` (`attemptReady`, `togglePick`).
  - Nikt nie jest zaznaczony na starcie, a „Start” jest nieaktywny, dopóki liczba się nie zgadza. Kolejność stuknięć to kolejność rzutów.
  - „Start” uruchamia mecz istniejącą akcją `startMatch` z opcjami meczu rekordu (`options` z `GET /api/lobby/records`, z Order w ATC; rekord co-op ma opcję co-op) i wybranymi graczami, bez Setupu i bez furtki do niego. Inną konfigurację daje „New match”.
  - Okno jest modalne jak `Dialog`: fokus wchodzi do środka, Esc, X, „Cancel” i stuknięcie w tło zamykają je ([Klawiatura i fokus](#klawiatura-i-fokus)). Stuknięcie w kafelek po cichu odbiera Pilota, jak „New match”.
- Dane z `GET /api/lobby/records?top=1` (`Stats.lobbyTop()` w `server/stats.ts`; pola `title` (nazwa gry), `sub` (opcje bez nazwy gry), `chase`, `coop`, `minPlayers`, `maxPlayers` w `LobbyRecord`; `label` zostaje dla okna „Record attempt” i aria), pobierane przy wejściu do lobby i po zmianie ostatniego meczu, a nie ze stanu huba. Bez parametru endpoint oddaje pełną listę w kolejności grup gier (`lobbyRecords()`), z której korzysta telefon. Rekordy X01 nie ma tu: X01 nie ma Ekranu rekordu ([STATYSTYKI.md](STATYSTYKI.md#rekordy-biura-x01)).
- „New match”, „Rematch”, Players i kafelki rekordów po cichu odbierają Pilota, gdyby miał go telefon.
- **Telefon-Pilot** ma ekran startu (PhoneHome) z tymi samymi częściami co kolumna startu, w px: u góry kafle Players i Effects, karta ostatniego meczu (wszyscy gracze, strona się przewija), „Office records” z kafelkami w 2 kolumnach (pełna lista w kolejności grup gier, gra po grze, bez stron i nagłówków), a New match i Rematch są przypięte na dole. Stuknięcie w rekord otwiera „New match” z grą i opcjami rekordu (Setup), a nie okno „Record attempt”.
- **Obrót tarczy:** raz w miesiącu lobby pokazuje żółty baner „Rotate the board 3 sectors” z przyciskiem „Done” (spready zużywają się nierówno). Baner jest, gdy obrotu jeszcze nie zapisano albo minęło 30 dni lub więcej. „Done” zapisuje datę na serwerze (`boardRotatedAt` w `settings`) i liczenie zaczyna się od nowa. Tylko w lobby: nie w meczu i nie na telefonie. Stan liczy się przy każdej zmianie stanu, więc serwer bez ruchu przez wiele dni pokaże baner dopiero po następnej zmianie.
- Nakładka QR („Scan to take control”) zostaje tylko na „Show QR” z telefonu-Pilota.

## Menu Pilota

Menu jest oknem dialogowym (`role="dialog"`, od 2026-11-18): fokus wchodzi do środka, Esc, X i stuknięcie w tło je zamykają i oddają fokus przyciskowi „Menu”, a Tab krąży po jego pozycjach. Ma tylko to, czego nie ma pod osobnym przyciskiem. Board panel otwiera status tarczy w nagłówku (od 2026-12-02 na kiosku też: pigułka statusu z ikoną tarczy na końcu, bez osobnej ikony obok).

**Układ** (od 2026-12-02, prototyp wariant D): każdy rodzaj pozycji wygląda inaczej, żeby się nie zlewały. Okno ma 440 px szerokości na kiosku i na telefonie.
- **Sound and light** (tylko Pilot): Sounds, Caller i LEDs jako kafelki-przełączniki (włączony pomarańczowy, z napisem On/Off), pod nimi pasek głośności (Mute, suwak, wartość) i wiersz „All effects and LED rules ›” do `/effects`.
- **This match** (Pilot w meczu: How to play z opisem meczu, na telefonie też Show QR), **Big screen** (Pilot na telefonie bez meczu: Show QR) albo **This device** (bez kontroli: Take control na pomarańczowo i Stats, pod nimi wiersz „Effects ›”): kafelki z obrysem i linią, co robią.
- **Theme** (od 2026-12-03, w każdym menu, także bez kontroli): wiersz z ikoną księżyca i przełącznikiem Dark | Light nad stopką. Wybór dotyczy tylko tej przeglądarki (`itdarts.theme` w localStorage, `theme` w `web/src/util.ts`) i jest ustawiany przed pierwszym renderem. Motyw kiosku zmienia się z menu na kiosku.
- **Stopka:** Report a bug jako cichy link z ikoną po lewej, End match albo Close app jako czerwony przycisk po prawej. New match to przycisk na ekranie głównym, a Players i Effects są przyciskami na ekranie głównym (kafle Players i Effects; kiosk: na dole prawej kolumny, pod kartą ostatniego meczu; telefon Pilota: pod nagłówkiem).

- **W trakcie meczu:** How to play i End match, z potwierdzeniem. W trakcie legu End match pyta też, czy zapisać mecz do statystyk („Save” albo „Discard”).
- **Bez meczu:** Close app, czyli wyjście z kiosku, z potwierdzeniem. Tylko na laptopie przy tarczy.
- **Na telefonie-Pilocie** dochodzi Show QR, które pokazuje nakładkę QR na Ekranie wyników. Telefon bez kontroli go nie ma.
- **Bez kontroli:** Take control i Stats.
- **Report a bug:** w każdym menu, także bez kontroli ([Zgłaszanie błędów](#zgłaszanie-błędów)).
- **Efekty:** w menu meczu i ogólnym (laptop i telefon-Pilot) są przełączniki Sounds, Caller i LEDs i pasek głośności z przyciskiem Mute ([EFEKTY.md](EFEKTY.md#dźwięk)); tylko u Pilota. Szczegóły Volume i Mute (od 2026-11-18):
  - **Volume** to master 0–100% (krok 5%), mnożnik nad wszystkim, co gra kiosk. Na prawo od suwaka stoi wartość w procentach, przy wyciszeniu „Muted”. Suwak ma 44 px wysokości i zapisuje się po puszczeniu (pointer, klawisz albo utrata fokusu).
  - **Mute** (ikona głośnika na lewo od suwaka) wycisza wszystko bez zmiany Sounds i Caller. Gdy jest włączony, przycisk ma czerwone tło i przekreślony głośnik, a suwak jest wygaszony.
  - **Podgląd:** po puszczeniu suwaka kiosk gra krótki dźwięk zmiany gracza na nowym poziomie, bez względu na to, który Pilot ruszył suwak (podgląd wysyła serwer). Bez podglądu przy Mute, przy Sounds off i przy samym Mute/Unmute albo przełącznikach.
  - Ustawienia są lokalne dla laptopa i przetrwają restart ([EFEKTY.md](EFEKTY.md#dźwięk)). W każdym menu, także bez kontroli, jest wejście „Effects” na stronę `/effects` ([EFEKTY.md](EFEKTY.md)). Układ strony z zakładkami opisuje [EFEKTY.md](EFEKTY.md#układ-strony), a makiety to A1–A4 i C.

## Players

Players i Stats to jedna strona „Players” na `/stats` (od 2026-12-03, z prototypu z 2026-12-02, runda 5). Zastępuje osobny ekran Players i decyzję D7. Kod: `web/src/screens/Stats.tsx`.

- **Lista:** karty graczy S3 ([STATYSTYKI.md](STATYSTYKI.md#prezentacja)), stuknięcie w kartę otwiera profil `/stats/:id`. Obok kart „This month” i podia rekordów wybranej gry.
- **Nowy gracz:** ostatnia karta to przerywana „+ New player”. Po stuknięciu zamienia się w pole imienia, kolory i „Create” / „Cancel”. Wolny kolor jest od razu zaznaczony, zajęte są przygaszone i nieklikalne. Widzi ją tylko Pilot.
- **Archiwalni:** pod kartami „Show archived (N)” rozwija szare wiersze z „Archived · last played …”. Stuknięcie otwiera profil, gdzie Manage ma „Restore”.
- **Manage na profilu:** przycisk „Manage” w rogu nagłówka gracza otwiera okno „Manage Ania” ze zmianą imienia, „Merge…”, „Archive” (albo „Restore”) i „Delete…” oraz „Done”. „Merge…” i „Delete…” otwierają potwierdzenia, „Archive” toast z „Undo”. Manage widzi tylko Pilot, bo serwer przyjmuje komendy graczy tylko od niego.
- **Mecz z historii:** wiersz „Recent matches” na profilu otwiera `/stats/:id/match/:matchId` z Podsumowaniem tego meczu ułożonym jak na telefonie, bez przycisków ([STATYSTYKI.md](STATYSTYKI.md#szczegóły-meczu-z-historii)).
- **Awatar:** ołówek na awatarze w nagłówku profilu otwiera edytor `/stats/:id/avatar` ([Własne awatary](#własne-awatary)). Ołówek widzi tylko Pilot.
- **Jedno wejście:** przycisk „Players” prowadzi na `/stats` w lobby na TV, na telefonie Pilota i u widza (dawniej „Players” i „Stats”). Kafel w menu widza to „Players · Stats and records”.
- **Odświeżanie:** lista pobiera się od nowa, gdy w stanie huba zmieni się gracz (nowy, imię, archiwum, awatar). Poprzednia lista zostaje na ekranie, dopóki nie przyjdzie nowa.

## Awatary graczy

Postanowienia z grillingu z 2026-11-27 (bez issue), wdrożone 2026-11-27. Makieta wariantów: `.scratch/avatars/mockup.html`. Powód: w Cricket przy 3 graczach z tarczą w hero kolumna ma ok. 120 u, więc „Aleksandra” się ucina.

### Własne awatary

Wdrożone 2026-12-03 z prototypu z 2026-12-02. Model w `server/avatar.ts` (`AvatarSpec`, `cleanAvatar`, `freeColor`), rysunek w `web/src/components/AvatarArt.tsx`, edytor w `web/src/components/AvatarEditor.tsx`. Awatar jest zapisany jako JSON w kolumnie `players.avatar`, a komenda `{ type: 'player', cmd: { action: 'avatar', id, avatar } }` go zmienia. Kolor przy zakładaniu idzie w `create` (`color`).

- **Rodzaje:** inicjały, ikona albo ludzik, zawsze na kole we własnym kolorze gracza. Domyślnie inicjały. Bez własnych zdjęć.
- **Kolor gracza:** jeden z 18 kolorów bez pomarańczu akcentu, każdy na tyle jasny, że litery i ikony są czarne. Dwóch graczy nie może mieć tego samego koloru: w wyborze zajęte kolory są zaznaczone i zablokowane. Kolor wybiera się przy zakładaniu gracza i zmienia w konfiguratorze. Gdy wszystkie 18 są zajęte, każdy kolejny gracz jest szary (szary może mieć wielu graczy). Gracze założeni przed wdrożeniem też startują szarzy i wybierają kolor sami.
- **Gość** dostaje losowy kolor, którego nie ma nikt w tym meczu (gdy takiego nie ma, szary). Zostaje przy inicjałach.
- **Ikona:** 26 ikon rysowanych czarną kreską.
- **Ludzik:** głowa bez twarzy unosi się nad ramionami, kolory płaskie, głowa pośrodku między wcześniejszymi wariantami Flat i Big head. Części:
  - 30 fryzur (od łysiny i przerzedzonych po zaczesane na bok, warkocz na ramieniu, dwa koki i długie loki), 15 kolorów włosów i 10 odcieni skóry;
  - 15 rodzajów zarostu z własnym kolorem (zarost w kolorze włosów zmienia się razem z nimi, osobno wybrany, np. siwa broda przy ciemnych włosach, zostaje), 9 rodzajów okularów (z opaską na oko) i 4 rodzaje kolczyków;
  - 14 nakryć głowy (chusta i turban zakrywają wszystkie włosy; czapka, beanie, bucket, fedora i bandana tylko górę), 13 krojów góry (od tank topu po garnitur z krawatem) i 11 kolorów góry (domyślnie ciemny odcień koloru gracza).

  Rozszerzone 2026-12-09, bo nie każdy znajdował w ludziku siebie. Postacie zapisane wcześniej dostają zarost w kolorze włosów i bez kolczyków (`cleanAvatar`).

  „Random” losuje postać.
- **Edytor (wariant K2):** `/stats/:id/avatar`, otwiera się ołówkiem na awatarze w nagłówku profilu gracza ([Players](#players)). Zmienić awatar może ten, kto ma Pilota (najczęściej główny ekran, zanim ktoś przejmie kontrolę telefonem), jak resztę Manage. Po lewej duży podgląd i „Where it shows” (karta z `/stats` i wiersz). Litery równe domyślnym inicjałom nie są zapisywane, więc zostają unikalne w składzie; wpisane litery należą do gracza. Po prawej Character / Icon / Initials, przy ludziku grupy Hair / Face / Outfit, kolor tła oraz Cancel i Save. Przełączniki to `SegmentedControl` z przesuwanym wskaźnikiem.
- **Kolor w meczu:** awatar zawsze ma własny kolor gracza. Paski, heatmapa, kolumny i imiona w Podsumowaniu zostają w kolorze miejsca (D2). Wyjątek to popup Leg won / Match won: awatar zwycięzcy ma tam obwódkę w kolorze miejsca.
- **Wycofany gracz:** awatar szarzeje cały, także ludzik i ikona.
- **Gdzie:**
  - wszystkie dzisiejsze miejsca (Cricket, gdy imię się nie mieści, Podsumowanie od 3 graczy, Nowy mecz, Record attempt, Numbers w Killerze, Rematch i ekran główny), we własnym kolorze;
  - lista Players i kafle Nowego meczu: własne awatary zamiast szarych inicjałów;
  - gry poza X01: tylko kafle graczy po prawej na Ekranie wyników i wiersze graczy na telefonie Pilota, a w Cricket nagłówki kolumn także wtedy, gdy imię się mieści;
  - popup Leg won / Match won: awatar zwycięzcy z obwódką;
  - Podsumowanie przy 2 graczach: duże awatary obok większych imion w nagłówku porównania (obok, nie nad: z awatarem nad imieniem tabela nie mieściła się w karcie TV, 1016 px na 960 px);
  - Ekran rekordu: awatary na podium nad imionami (pierwsze miejsce największe) i większe przy imionach w wierszach Personal best;
  - `/stats`, profil i Compare ([STATYSTYKI.md](STATYSTYKI.md#prezentacja)).
- **Bez awatarów:** X01 w trakcie gry (hero i wiersze), hero we wszystkich grach, bull-off i rekordy w lobby.
- **Rozstrzygnięte 2026-12-03:** szary kolor, gdy 18 jest zajętych, i dla graczy sprzed wdrożenia; awatar zmienia Pilot.

Z wcześniejszych awatarów z inicjałami (2026-11-27) zostaje:

- **Rola:** okrągły awatar z inicjałami zastępuje imię tylko tam, gdzie imię się nie mieści. Obok imienia stoi w Nowym meczu (kafle Players, chipy Options), w Podsumowaniu od 3 graczy i w legendzie Cricketa.
- **Miejsce w meczu to miejsce w składzie**, nie kolejność rzutów: kolor miejsca (obwódka zwycięzcy, paski i heatmapa w Podsumowaniu) wynika z pozycji w składzie, a numer w kolumnie Cricket od 5 graczy to kolejność rzutów.
- **Wygląd w meczu:** czarne litery i ikony na kolorze gracza (D2: tekst na kolorach graczy jest czarny). Aktywnego gracza dalej wskazuje pomarańczowa kolumna albo wiersz; awatar się nie zmienia. Pełne imię jest w `title`; `aria-label` (z rolą `img`) dostaje awatar tylko tam, gdzie imienia nie widać (Cricket w trybie awatarów, Numbers w Killerze). Gdzie imię stoi obok awatara (Nowy mecz, Podsumowanie, legenda Cricket), awatar jest ozdobny: `aria-hidden` i sam `title`, żeby czytnik nie mówił imienia dwa razy.
- **Inicjały są unikalne w obrębie listy** (`initialsOf(names)` w `web/src/match.ts`) (skład meczu albo wszystkie kafle Players): dwa słowa dają pierwsze litery słów („Kuba G.” → KG), jedno słowo dwie pierwsze litery, a przy kolizji pierwsza litera i kolejna litera imienia, która daje wolną parę (Anna AN, Andrzej AD). Nazwa z cyfrą daje pierwszą literę i cyfry („Guest 2” → G2). Inicjały na kaflu mogą się różnić od tych w meczu, bo lista do porównania jest inna.
- **Goście:** inicjały z nazwy („Ola” → OL) w kolorze, którego nikt w składzie nie ma (`facesOf` w `web/src/match.ts`). Dopisek „guest” jest tylko w Nowym meczu.
- **Komponenty:** `Avatar` (`web/src/components/Avatar.tsx`: `a` to `AvatarSpec`, `left` dla wycofanego, `ring` dla obwódki, pełne imię w `title` i `aria-label`, z `decorative` bez `aria-label`, gdy imię stoi obok), `useFaces` (awatary składu) i `AvatarChip` w tym samym pliku; stos awatarów Rematch i Players w `Home.tsx`; `HolderAvatars` w `ResultCard.tsx` dla posiadaczy rekordów. Kolor miejsca to `playerColor(i)` z `Compare.tsx`, `i` to indeks w składzie meczu.
- **Gdzie:**
  - **Cricket:** przeglądarka mierzy nagłówki kolumn. Gdy którekolwiek imię się nie mieści, wszystkie kolumny dostają awatar, a w lewej kolumnie pod wynikiem stoi legenda „awatar → imię”. Gdy wszystkie się mieszczą, zostają imiona i nie ma legendy. Od 5 graczy zawsze numer miejsca i awatar, a legenda „numer, awatar → imię”. Pomiar: `CricketGrid` w `useLayoutEffect` (przed malowaniem) sprawdza `scrollWidth > clientWidth` na spanach imion i powtarza go przy zmianie rozmiaru siatki (`ResizeObserver`) i po załadowaniu fontów. Imiona zostają w DOM także przy awatarach (ukryte), więc pomiar nie zależy od tego, co widać, i nie ma pętli. Wynik (`overflow`) trzyma w stanie `MiniMain` w `Scoreboard.tsx`, wspólny rodzic hero i siatki: siatka ustawia go z efektu przed malowaniem, więc hero z legendą i kolumny zmieniają się w tej samej klatce. Decyzja to czysta `cricketHeaders` w `match.ts`.
  - **Podsumowanie od 3 graczy:** nad kolumną awatar, pod nim imię w jednej linii z wielokropkiem, zamiast łamania w środku słowa.
  - **Telefon:** linie „imię liczba” (np. „Numbers: Anna 20 · …” w `web/src/screens/Phone.tsx`) jako chipy awatar + liczba (`AvatarChip`; dziś tylko „Numbers” w Killerze, `roster.map` z `.name` w `Phone.tsx` nie ma innych takich linii). Takie miejsca znajduje grep po `roster.map` z `.name` w widokach telefonu.
  - **Ekran główny** (lobby i telefon, `web/src/components/Home.tsx`): Rematch ze stosem awatarów graczy, którzy zostają, karta ostatniego meczu z awatarem przy każdym imieniu i kafel Players ze stosem awatarów, w kolorach z ostatniego meczu albo listy graczy. Imiona stoją obok (w linii Rematch od 4 graczy dwa i „+N”), więc awatary są ozdobne. Kafelek rekordu ma awatar rekordzisty (`HolderAvatars`).

## Bull-off z tarczy

Gdy opcja bull-off to „Closest to bull” albo PDC, mecz zaczyna się od rzutów w bulla. Serwer liczy odległość od środka z coords Board Managera (1 = 170 mm, zewnętrzna krawędź double).

- Każdy rzuca jedną lotkę, w kolejności z setupu. Po każdej lotce takeout. Lotka rzucona przed takeoutem jest ignorowana.
- **Closest:** wygrywa najmniejsza odległość. Każdy, kto jest mniej niż 5 mm od lidera, remisuje z nim (próg `TIE_MM` w `games/bulloff.ts`). **PDC:** bez progu, remis to ta sama odległość albo to samo pole co lider (bull albo 25).
- Remis: rzucają ponownie tylko remisujący z liderem, w odwrotnej kolejności. Tak samo przy 3+ graczach. Dogrywka jest tylko o pierwsze miejsce, dalsze miejsca się nie dogrywają.
- Lotka poza tarczą liczy się po odległości. Lotka bez coords jest ostatnia. Niewykryta lotka: rzuca się jeszcze raz.
- **Kolejność gry** to ranking bull-offu, nie rotacja z setupu: zwycięzca, potem pozostali uczestnicy dogrywek (kto doszedł do późniejszej rundy, jest wyżej, a w tej samej rundzie decyduje odległość z niej), potem reszta według odległości z pierwszej rundy. Przy równej odległości albo bez coords decyduje kolejność z setupu, a lotka bez coords jest za wszystkimi z coords. Tak samo w PDC.
- W X01 zaczynający kolejny leg (i set) przesuwa się o jedno miejsce w kolejności gry. Minigierki, w których zaczynający przesuwa się co rundę (Knockout, Higher or Lower), też idą po kolejności gry.
- Kolejność wynika z logu meczu, więc Undo i Poprawka ją przywracają. Lista graczy na Ekranie wyników i na telefonie pokazuje graczy w kolejności gry.
- **Kolejność rzutów w bull-offie jest losowana** (od 2026-11-20): serwer przetasowuje graczy z lobby przy starcie meczu, a zapisany skład ma już tę kolejność, więc log i odtwarzanie są stałe. Rematch z bull-offem losuje od nowa. Bez bull-offu kolejność z lobby zostaje, także rotacja w Rematch. „Kolejność z setupu” w remisach i w „X starts” znaczy więc wylosowaną kolejność.
- Przy jednym graczu bull-offu nie ma, nawet gdy opcja jest włączona. Serwer zapisuje wtedy mecz z bull-offem „Off”.
- Undo zdejmuje ostatnią lotkę bull-offu. Przyciski „X starts” na Pilocie zostają jako ręczne nadpisanie: X zaczyna, a reszta idzie po kolejności z setupu.
- **Ekran** (kiosk): karta o stałej wysokości. U góry kicker „BULL-OFF”, w dogrywce „BULL-OFF · ROUND 2”. Z lewej tarcza 740 px przycięta do kwadratu (zaokrąglone rogi, od 2026-12-02), w pełnych kolorach jak każda tarcza (od 2026-12-02, wcześniej szare sektory), z zoomem `R = clamp(1,1 × najdalsza lotka, 112, 185)` mm: ring trebli prawie na styk, a lotka za treblem oddala widok aż do całej tarczy. Kropki lotek z imionami (imiona nie nachodzą na siebie) i przerywany okrąg dla każdej lotki. Lider na pomarańczowo, remisujący na żółto.
- Z prawej status o stałej wysokości (2 linie nagłówka i podpis; długi tekst się zmniejsza, ale nie rozpycha karty): „X, throw at the bull”, „Take out the dart” z „X next”, „Too close: 3.0 mm” na żółto z „Ola and Ania throw again · take out the dart” (PDC: „Tie in the Bull”), w dogrywce podpis „Rethrow: Ania vs Ola were 3.0 mm apart”, po rozstrzygnięciu „X starts” na zielono z „Take out the dart”.
- Pod statusem lista rundy, zawsze od tej samej wysokości: miejsce, imię, pole i mm, od najbliższej. Ci, co jeszcze nie rzucali, mają „–” na dole, a rzucający ▶ i obwódkę (oprócz czasu takeoutu). W dogrywce odpadli z wcześniejszych rund są przygaszeni na dole z podpisem „round 1”. Po rozstrzygnięciu lista staje się kolejnością gry („PLAYING ORDER”, 1., 2., …). Pod listą przyciski „X starts” dla Pilota.
- Telefon: te same części jedna pod drugą (status, tarcza, lista, przyciski).
- Po rozstrzygnięciu pierwszy leg rusza po takeoucie.
- Lotki bull-offu są w logu meczu z coords, ale nie liczą się do statystyk.
- Działa we wszystkich grach (X01 i minigierki przez `games/turns.ts`).

### Limit Tur

Grilling z 2026-12-07 ([#16](https://github.com/jgoliszewski/ITDarts/issues/16)). Opcja X01 „Max rounds”: Off, 10, 15 albo 20, domyślnie Off. Chodzi o to, żeby słabszy skład nie grał 501 bez końca.

- **Co liczymy:** każdy gracz rzuca w legu najwyżej N Tur. Leg kończy się po N-tej Turze ostatniego gracza w kolejności (po jej takeoucie), więc wszyscy rzucają tyle samo i zaczynający nie ma przewagi. Licznik zaczyna się od nowa w każdym legu. Gracz wycofany z legu albo z meczu się nie liczy.
- **Kto wygrywa:** najmniejszy wynik do zejścia. Gracz, który nie zrobił double in, ma pełny wynik startowy.
- **Remis:** bull-off z tarczy tylko między remisującymi, na tym samym ekranie co bull-off na start (sekcja wyżej), w kolejności z legu. Reguła jak w meczu (Closest albo PDC), a przy Random to Closest. Status po rozstrzygnięciu: „X wins the leg”, przyciski Pilota „X wins” tylko dla remisujących. Wynik nie zmienia kolejności gry: następny leg zaczyna gracz z normalnej rotacji. Po takeoucie lotki z bull-offu widać kartę końca legu. Undo zdejmuje ostatnią lotkę bull-offu albo wybór z Pilota, a potem wraca do ostatniej Tury legu. Pilot ma Undo przez cały bull-off legu, także przed pierwszą lotką.
- **Następny leg** (w match mode): karta końca legu czeka, bo ostatnia Tura jest już wyjęta. Leg zaczyna pierwsza lotka z tarczy (lotka liczy się już w nowym legu) albo „Next leg” na Pilocie z podpowiedzią „Next leg starts with the first dart”. Undo z początku następnego legu wraca do karty końca legu, a kolejne cofa rozstrzygnięcie.
- **Wycofanie gracza** z meczu po rozstrzygnięciu legu nie zmienia zwycięzcy tego legu. Liczy się od następnego.
- **W trakcie legu** nie ma licznika Tur ani „Final round”. Limit widać tylko w opisie meczu: „X01 · 501 · Double out · 15 rounds · First to 3 legs”.
- **Koniec legu** jak po checkoucie: karta „Leg N won”, caller (`gameshot_lN`, `matchshot`), Momenty i dźwięki. Zamiast kafelka Checkout jest „Won on: Rounds” (na karcie końca legu i meczu). Po remisie karta czeka, aż lotka z bull-offu zostanie wyjęta. Bez nowego Momentu i bez nowych nagrań.
- **Statystyki:** [STATYSTYKI.md](STATYSTYKI.md#statystyki-x01).

## Panel tarczy

- Na laptopie jest popupem na środku ekranu (od 2026-12-02, prototyp wariant D, zamiast szuflady z prawej), a na telefonie osobnym ekranem z tymi samymi częściami jedna pod drugą. Otwiera go status tarczy w nagłówku.
- **Lewa strona: tarcza** (`TargetBoard`) z lotkami, które widzą kamery: bez testu lotki od ostatniego takeoutu albo resetu, w Test board wszystkie lotki od początku testu (`boardDarts`); ostatnia lotka pomarańczowa. Nad tarczą, w jednym wierszu, etykieta „Live · darts on the board” albo żółta „Test · darts here do not count” i po prawej przełącznik Test board (od 2026-12-02; wcześniej był osobnym wierszem pod tarczą i ją pomniejszał).
- **Prawa strona:** „Board” i X, duży status (Connected, Detection off, Calibrating · 20 s, Offline; tło żółte przy pracy i bez detekcji, czerwone offline), fakty (adres, wersja Board Managera, ostatnie zdarzenie, ostatnia ramka), kafelki akcji po 3 w rzędzie, notka o Board Managerze z linkiem i zwijane „Events” (ostatnie 30 zdarzeń z godziną i coords, w środku zwijane „Raw” z ostatnią ramką JSON).
- Kafelki akcji:
  - Reset;
  - Start/stop detekcji;
  - Calibrate, z potwierdzeniem i informacją o około 60 s;
  - LEDs to white;
  - Restart Board Managera, z potwierdzeniem (czerwony);
  - Fake board (włączony ma pomarańczowy obrys);
  - Board Manager, tylko na kiosku ([niżej](#board-manager-na-kiosku)).
  Offline i w trakcie kalibracji albo restartu wszystkie poza LEDs to white i Fake board są wyłączone. Board Manager jest wyłączony tylko offline.
- „LEDs to white” ustawia oba ringi WLED na ciepłą biel (`WARM`) bez względu na przełącznik LEDs, gdy ledy utkną w innym kolorze. Bez adresu WLED serwer odpowiada „Set the WLED address first”. Kolejny stan bazowy albo Moment normalnie go nadpisze.
- „Fake board”: serwer uruchamia symulator Board Managera na `:3180` i łączy się z nim zamiast z prawdziwą tarczą. Gdy na tym porcie odpowiada prawdziwy Board Manager na tym samym laptopie (Autodarts na Ubuntu, `localhost:3180`), symulator bierze następny wolny port, np. `:3181` (od 2026-12-09, `pickFakeBoardPort` w `server/config.ts`). Symulator rozpoznaje się po wersji z końcówką `-fake`, a link „Open fake board” w notce otwiera stronę do klikania lotek. Wyłączenie wraca do adresu z `config.json`. Wybór nie przetrwa restartu serwera.
- Ustawienia kamer i detekcji zostają w Board Managerze (`:3180`). Link „Open Board Manager” w notce otwiera jego stronę (`http://<adres tarczy>/`, od wersji 2.1.0) w nowej karcie. Przy tarczy pod `localhost` link prowadzi pod adres serwera, z którego telefon otworzył stronę, bo `localhost` na telefonie to sam telefon. Przy Fake board go nie ma. Kiosk na laptopie nie pokazuje tego linku ani „Open fake board”, bo w trybie kiosku nie ma kart ani powrotu. Ma za to kafelek Board Manager.
- <a id="board-manager-na-kiosku"></a>**Board Manager na kiosku** (od 2026-12-09, grilling w rozmowie): kalibracja i podgląd kamer bez wychodzenia z aplikacji.
  - Kafelek „Board Manager” z podpisem „Cameras, calibration” w siatce akcji, tylko na kiosku (`isLocal`). Telefon zostaje przy linku w notce, bo nowa karta działa tam dobrze, a ekran jest za mały na ramkę.
  - Dotknięcie otwiera nakładkę na cały ekran: pasek z „Back” i nazwą, pod nim ramka (`iframe`) ze stroną Board Managera. Strona Autodarts (2.2.0) nie wysyła `X-Frame-Options` ani `frame-ancestors`, więc daje się osadzić. Aplikacja się nie przeładowuje, a „Back” (albo Esc) wraca do Panelu tarczy.
  - Działa w lobby i w trakcie meczu, bo Panel tarczy otwiera się z menu Pilota. Menu meczu nie dostaje osobnego skrótu.
  - W meczu nakładka zostaje, dopóki jej nie zamkniesz. Wykrywanie działa dalej i lotki liczą się w meczu, więc da się patrzeć na kamery w trakcie rzucania.
  - Przy Fake board ta sama nakładka pokazuje stronę symulatora do klikania lotek („Fake board” w pasku).
  - Offline kafelek jest wyłączony z podpisem „Offline”, bo ramka pokazałaby tylko błąd Chrome; obok zostaje Restart.
  - Nazwa „Board Manager” jest taka sama po polsku, bo to nazwa programu Autodarts.
- **Test board** (od 2026-10-28; od 2026-12-02 przełącznik nad tarczą w panelu, bez osobnego widoku na cały ekran): tarcza pokazuje lotki rzucone w teście, a reszta panelu zostaje, jak była. Offline przełącznika nie da się włączyć.
  - W trakcie testu lotki i takeouty nie trafiają do meczu. Koniec testu nie resetuje tarczy, a lotki wyciągnięte w teście się nie liczą.
  - Test kończy się wyłączeniem przełącznika, zamknięciem panelu albo sam po 10 minutach, żeby zapomniany test nie połykał lotek w meczu.
  - Serwer zawsze trzyma ostatnie 30 zdarzeń, więc w „Events” widać też, co działo się przed testem. Błędy akcji (np. kalibracji) też trafiają do listy.

## Stany awaryjne

- **Brak tarczy:** oba ekrany pokazują baner „Brak tarczy, wpisuj rzuty ręcznie”, a Pilot przełącza się na klawiaturę z zakładki „All” jako główne wejście. Gdy tarcza wraca, baner znika.
- **Wznowienie po restarcie:** mecz wraca od razu na oba ekrany. Pilot pokazuje dyskretne „Mecz wznowiony” z opcją zakończenia.

## Zgłaszanie błędów

Błędy wychodzą w trakcie gry, a naprawiamy je hurtowo później, z Claude.

- „Report a bug” w menu otwiera dialog z polem opisu. Zgłosić może każdy: Pilot, widz na telefonie i kiosk.
- Serwer zapisuje zgłoszenie jako plik `bugs/<czas>.json`, pod gitem, tak samo jak `effects/`. W pracy robisz commit i push, a przy naprawie pull.
- Do opisu serwer dokleja: czas, commit aplikacji (z „-dirty”, gdy działały lokalne zmiany), urządzenie (nazwa, kiosk, Pilot), ekran, user agent i cały rekord trwającego meczu z logiem zdarzeń. Z logu da się odtworzyć mecz w teście.
- Naprawione zgłoszenie usuwa commit z poprawką. W `bugs/` leżą więc tylko otwarte, a historia zostaje w gicie.

## Poza zakresem

- Efekty, dźwięki, WLED, animacje i caller: [EFEKTY.md](EFEKTY.md). Paczka nagrań callera: [#5](https://github.com/jgoliszewski/ITDarts/issues/5).
- Minigierki, ich setup, „How to play” i Ekran rekordu: [GRY.md](GRY.md).
- Widok „Stats” i zapis wyników: [STATYSTYKI.md](STATYSTYKI.md). Ranking: [#6](https://github.com/jgoliszewski/ITDarts/issues/6).
