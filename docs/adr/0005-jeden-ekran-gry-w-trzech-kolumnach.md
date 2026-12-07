# Jeden Ekran wyników w trzech kolumnach dla wszystkich gier

Od 2026-12-04 każda gra ma ten sam Ekran wyników w trzech kolumnach: po lewej gracz, który rzuca (imię, duża liczba, panel rekordu, statystyki), w środku scena gry z paskiem lotek pod nią, po prawej kafelki graczy i przyciski Pilota. Wcześniej X01 i minigierki bez tarczy miały hero z listą po prawej, a gry z tarczą osobny układ w trzech kolumnach, więc każda gra rosła własnymi wyjątkami (chipy Catch 40, plakietki rekordów w trzech miejscach, chorągiewki 121, karta „THIS MATCH”). Gry dzielą się na dwa szablony środka: tarcza (ATC, Cricket i reszta gier z tarczą) oraz liczby (X01, 121, Catch 40 i reszta). Wspólne elementy to panel rekordu, kafelek gracza A z komórkami gry i paskiem postępu oraz Pasek podejścia (lotki podejścia 121 i Catch 40). Odrzuciliśmy dalsze łatanie starych układów, bo każdy nowy element trzeba było projektować osobno dla każdej rodziny gier. Makieta: `.scratch/game-screens/mockup.html`.

## Consequences

- Nowa gra wybiera szablon środka i podaje dane (komórki kafelka, kluczowa wartość wiersza, statystyki, rekord), zamiast dostawać własny układ.
- Rekord w trakcie gry ma jedno miejsce: panel rekordu w lewej kolumnie. Plakietki, chipy i chorągiewki znikają.
- Drabinka 121 (`Ladder`) ustępuje osi celów, wspólnej z Catch 40. Najpierw pionowej przy prawej krawędzi sceny, od 2026-12-07 poziomej wzdłuż dolnej krawędzi, bo pionowa zabierała blokowi trasy szerokość i checkouty wychodziły za małe ([UI.md](../UI.md#ekran-wyników)).
- Rozmiary listy zależą tylko od liczby graczy: kafelek A do 4, wiersz jednoliniowy od 5. Znikają osobne progi dla gier z tarczą.
- Gry, których makieta nie pokazała, mapujemy na najbliższy szablon i poprawiamy dopiero przy graniu.
- Reguły sprzed zmiany odwrócone w [UI.md](../UI.md#ekran-wyników): serca są pełne, sety jako kropki, pasek postępu ma każdy kafelek, ATC znów pokazuje lotki.
