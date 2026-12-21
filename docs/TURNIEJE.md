# ITDarts: turnieje

Postanowienia z grillingu z 2026-12-08 ([#15](https://github.com/jgoliszewski/ITDarts/issues/15)). Pojęcia są w [GLOSSARY.md](../GLOSSARY.md#turnieje), model danych w [ADR 0007](adr/0007-turniej-liczony-z-wynikow-meczow.md).

## Czym jest

Turniej to wydarzenie w biurze na jednej tarczy. Zwykle trwa jedno popołudnie, ale może się ciągnąć kilka dni. Kilka turniejów może trwać jednocześnie, a jeden Gracz może grać w kilku naraz.

Każdy mecz turniejowy to zwykły mecz 1 na 1. Mecze dla wielu graczy, pary i drużyny są poza zakresem.

## Format

Turniej ma jeden z dwóch formatów:

- **Puchar** (single elimination), 3–32 uczestników. Drabinka ma rozmiar najbliższej potęgi 2 (6 graczy daje drabinkę na 8). Wolne losy są w 1. rundzie i są rozłożone tak, żeby w 2. rundzie nikt nie trafił na puste miejsce. Wolny los oznacza automatyczny awans i nie jest meczem.
- **Liga** (każdy z każdym, raz), 3–8 uczestników. O miejscu w tabeli decydują kolejno:
  1. liczba wygranych meczów,
  2. różnica legów,
  3. mecz bezpośredni.

  Jeśli to nie rozstrzyga (także przy remisie trzech graczy), organizator rozgrywa bull-off albo zostawia ex aequo. Remisów meczów nie ma, więc tabela nie ma punktów 3/1/0. Mecz Cricket to jeden leg, więc w lidze Cricket różnica legów powtarza bilans meczów i tabela nie ma kolumn legów.

  Remis na 1. miejscu po ostatnim meczu rozstrzyga Pilot na stronie turnieju: wskazuje zwycięzcę bull-offu, rzuconego na tarczy poza aplikacją, albo wybiera „Shared”. Przy ex aequo każdy remisujący wygrywa turniej i dostaje go do „Tournaments won” (2026-12-08, przy planie wdrożenia).

Na później: grupy z fazą pucharową, double elimination, rewanże w lidze i rozstawienie z rankingu ([#6](https://github.com/jgoliszewski/ITDarts/issues/6)).

## Gra i ustawienia

- Gra: X01 albo Cricket, wybrana raz na cały turniej.
- Ustawienia meczu (np. 501, Double out, First to 2 legs) są wspólne dla wszystkich meczów. X01 musi mieć Match mode Legs albo Sets: przy „Off” mecz nie kończy się sam, więc nie dałby wyniku (kreator nie przechodzi dalej, a serwer odrzuca taki turniej).
- W pucharze X01 finał może mieć osobne „First to” (więcej legów lub setów niż reszta meczów). Kreator nie pozwala ustawić finału krótszego niż reszta meczów, a zmiana Legs/Sets wraca do „First to” meczów.
- Każdy mecz turniejowy zaczyna się bull-offem (Closest). Turniej nie ma wyboru „Who throws first”.

## Uczestnicy i rozstawienie

- Uczestnikiem może być Gracz albo Gość.
- Rozstawienie jest losowe. Przed startem organizator może zamienić miejscami dwóch uczestników albo wylosować drabinkę od nowa.
- Przed startem skład i pary można dowolnie zmieniać. Po starcie nie można nikogo dopisać, można tylko wycofać uczestnika.

## Przebieg

- **Gotowe mecze:** mecz turniejowy jest gotowy, gdy znani są obaj gracze, a mecz nie ma jeszcze wyniku. Lobby pokazuje gotowe mecze ze wszystkich aktywnych turniejów. Pilot stuka w mecz, a ten startuje z gotowym Składem i ustawieniami turnieju. Kolejność rozgrywania meczów jest dowolna.
- **Zwykły mecz** między uczestnikami, rozegrany przez Nowy mecz, nie liczy się do turnieju.
- **Przerwany mecz:** mecz turniejowy zakończony przez End match przed zwycięstwem nie daje wyniku w turnieju i wraca na listę gotowych.
- **Wycofanie z turnieju** daje walkower:
  - w pucharze przeciwnik przechodzi dalej,
  - w lidze wszystkie nierozegrane mecze wycofanego gracza są przegrane walkowerem (w tabeli jako wygrana przeciwnika z legami 0:0), a rozegrane zostają.
  - walkower raz dany zostaje: gdy wycofali się obaj gracze nierozegranego meczu, wygrywa go ten, kto wycofał się później, bo był jeszcze w turnieju, gdy odszedł rywal (kolejność z daty wycofania).
- **Walkower** nie jest meczem i nie trafia do statystyk.
- **Koniec turnieju:** puchar kończy wynik finału, ligę ostatni mecz. „End tournament” z potwierdzeniem zamyka turniej wcześniej: turniej zostaje w historii jako niedokończony, bez zwycięzcy, a rozegrane mecze zostają w statystykach. Turniej nie wygasa sam.
- **Kto zarządza:** każdy Pilot, bez uprawnień (jak w całej aplikacji, [WIZJA.md](WIZJA.md)). Usunięcie turnieju wymaga potwierdzenia.

## Ekrany

- **Kreator turnieju na Pilocie:** Format (Puchar / Liga) → Players → Game i Options (w pucharze X01 także „Final: First to”) → Draw → Start. Draw to podgląd drabinki z zamianą dwóch uczestników i „Draw again”. Liga nie ma kroku Draw, bo kolejność uczestników niczego w niej nie zmienia. Nazwa jest na ostatnim kroku: domyślnie gra i data, np. „501 · 8 Dec”, i można ją zmienić.
- **Lobby:** karta „Tournaments” w kolumnie startu pod „Rematch”, widoczna zawsze (od 2026-12-21; wcześniej tylko przy trwającym turnieju, w miejscu „Game on?”, z przyciskiem „New” i startem gotowego meczu, a lista była w Menu). Cała karta to jeden przycisk do listy turniejów; tworzenie turnieju i start meczu są tylko tam. Karta pokazuje turnieje z ich stanem („4 matches ready”, „No match ready”, „Tie for first place”): duży ekran pierwszy, telefon wszystkie. Bez turnieju: „No tournament running · Bracket and League”.
- **Strona turnieju** (Ekran wyników i telefon): drabinka z liniami albo tabela, mecze gotowe, rozegrane i czekające na rywala. Na telefonie drabinka przewija się w bok. Działa jak Podsumowanie meczu: Pilot ją otwiera i zamyka, a do tego czasu pokazują ją wszystkie ekrany, także podium po finale na dużym ekranie.
- **Koniec meczu turniejowego:** karta wyniku z dopiskiem o awansie („Ania → Final”, po meczu rozstrzygającym „Ania wins the tournament”) i jak zwykle przyciskiem „Summary”. Podsumowanie meczu turniejowego ma ten sam dopisek i przyciski „Back to lobby”, „Back to tournament” i „Next match” (gdy jakiś mecz jest gotowy). Po meczu rozstrzygającym „Back to tournament” pokazuje stronę turnieju z podium. Bez Rematch i New match, a lobby po meczu turniejowym też nie ma Rematch. „Next match” startuje pierwszy gotowy mecz tego samego turnieju; inny mecz Pilot wybiera ze strony turnieju.
- **Zwycięstwo w turnieju:** Moment `tournamentWon` (efekty i LED) i ekran zwycięzcy z podium. Moment pada zwycięską lotką ostatniego meczu, przed „Match won”. Na start gra dźwięk i ledy Match won. Podium Pucharu ma dwóch graczy na 3. miejscu (przegrani półfinałów), bo nie ma meczu o 3. miejsce.
- **Historia:** lista zakończonych turniejów ze zwycięzcą na stronie Tournaments.

Podglądu drabinki w trakcie meczu nie robimy, bo Ekran wyników nie ma na niego miejsca.

## Statystyki i rekordy

- Mecz turniejowy liczy się do statystyk, rekordów i Okna jak zwykły mecz.
- Profil Gracza ma licznik „Tournaments won”.
- Wolny los i walkower nie trafiają do statystyk.
- Filtra „tylko turnieje” w statystykach nie ma.
