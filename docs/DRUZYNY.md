# ITDarts: mecze drużynowe

Postanowienia z grillingu z 2026-12-14. Pojęcie [Drużyna](../GLOSSARY.md#drużyna) jest w słowniku. Makieta kroku Players (decyzje D1 i D2) leży lokalnie w `.scratch/teams/warianty.html`.

## Zakres

- Drużyny są w **X01** i w **Cricket**.
- Poza zakresem, na później: drużyny w pozostałych minigierkach, turnieje drużynowe (turniej zostaje 1 na 1, [TURNIEJE.md](TURNIEJE.md)), statystyki drużyn (winrate par, „najlepsza para”) i przycisk „Balance”, który wyrównywałby drużyny według średnich.

## Drużyny w meczu

- Mecz ma 2–4 drużyny, a wszystkie razem najwyżej 8 graczy. Każda drużyna ma co najmniej jednego gracza.
- Drużyny mogą mieć różną liczbę graczy. W 2v1 solista rzuca każdą Turę swojej drużyny, czyli dwa razy częściej niż każdy z pary.
- Goście mogą grać w drużynach, także w drużynie złożonej z samych gości. Jak wszędzie, nie zbieramy ich statystyk.
- **Nazwa** drużyny powstaje z imion graczy w kolejności rzucania: „Kuba & Marek”, przy trzech i więcej „Ania, Ola & Ewa”.
- **Kolor** drużyny to kolor jej miejsca: drużyny 1–4 mają kolory `--p1`–`--p4`, czyli te same kolory, które gracze mają w Podsumowaniu meczu i Compare.

## Wynik

- Drużyna ma jeden wspólny wynik. W X01 to wspólna reszta (np. 501), a check-in dotyczy całej drużyny. W Cricket wspólne są znaczniki i punkty.
- Każdy gracz rzuca własne Tury. Checkout albo zamknięcie sektora zalicza się drużynie, a w statystykach temu, kto rzucał.
- Cricket Mode działa bez zmian, tylko zamiast graczy są drużyny. W „Cut-throat” punkty dostają drużyny, które mają sektor otwarty.

## Kolejka

- Drużyny przeplatają się Turami: A1, B1, C1, A2, B2, C2… W 2v1 kolejka idzie A1, B1, A2, B1.
- W drużynie gracze rzucają w swojej kolejności, a **rotacja ciągnie się przez legi**. W następnym legu pierwszą Turę dla drużyny rzuca gracz, który w poprzednim legu był w drużynie następny w kolejce.
- Następny leg X01 zaczyna następna drużyna, tak jak dziś następny gracz.

## Kto zaczyna

- „Who throws first” działa na drużynach, nie na graczach.
- **Random** losuje drużynę, która zaczyna.
- **Closest** i **PDC:** każda drużyna rzuca jedną lotką, a rzuca jej pierwszy gracz.
- Remis na [Limicie Tur](UI.md#limit-tur) rozstrzyga bull-off drużyn według tych samych zasad.

## Limit Tur

„Max rounds” liczy się na drużynę: przy „15 rounds” każda drużyna ma w legu 15 Tur, bez względu na liczbę graczy. Runda to jedna Tura każdej drużyny. Po ostatniej rundzie leg wygrywa drużyna z najmniejszą resztą.

## Wycofanie gracza

- Po [wycofaniu z meczu albo z legu](UI.md#wycofanie-gracza) drużyna gra dalej pozostałymi graczami, a kolejka w drużynie pomija wycofanego.
- Wycofanie ostatniego gracza drużyny wycofuje całą drużynę.
- Gdy w grze zostaje jedna drużyna, wygrywa tak, jak dziś wygrywa ostatni gracz.

## Tworzenie drużyn (krok Players)

Wybrane w makiecie: wariant A4 (D1) i samo Shuffle (D2).

- Drużyny ustawia się w karcie składu w kroku Players Nowego meczu, bez osobnego kroku.
- Przełącznik **„Teams”** z wartościami Off / 2 / 3 / 4 stoi w karcie składu pod licznikiem. Jest tylko w X01 i Cricket. Przy mniej niż 3 graczach jest przygaszony z dopiskiem „With 3 or more players”, tak jak „Who throws first” poniżej 2 graczy.
- Po włączeniu gracze rozkładają się na drużyny na zmianę według kolejności wybierania: 1. gracz do drużyny 1, 2. do drużyny 2 i tak dalej. Kolejność w drużynie to kolejność wybierania.
- **Kafelek drużyny** to pigułka w kolorze drużyny: numer drużyny w kółku, nazwa z imion i nakładające się awatary, na tle z domieszką koloru drużyny i z obrysem w tym kolorze.
- Stuknięcie w gracza w drużynie przenosi go do następnej drużyny. Podpowiedź nad składem: „Tap a player to move them”.
- **„Shuffle teams”** losuje podział od nowa i zachowuje liczebności drużyn (3 i 2 zostaje 3 i 2).
- „Who throws first” ma dopisek „One dart per team”, a opisy kart mówią o drużynach („Starting team drawn at the start.”, „Bull-off: first player of each team.”).
- „Next · Options” jest zablokowany, gdy któraś drużyna jest pusta.
- Na telefonie układ jest ten sam, w jednej kolumnie.

## Ekran wyników

**X01:**

- Kafelek gracza w prawej kolumnie staje się kafelkiem drużyny: kolor drużyny, awatary graczy (rzucający w obrysie), wspólna reszta i legi albo sety.
- Lewa kolumna: duże imię rzucającego, pod nim mniejsza nazwa drużyny, reszta drużyny i Checkout albo Setup dla tej reszty.
- Statystyki: średnia drużyny w meczu i obok średnia rzucającego.

**Cricket:** siatka ma jedną kolumnę na drużynę, z awatarami w nagłówku. Hero pokazuje rzucającego i nazwę drużyny, a MPR rzucającego liczy się z jego własnych znaczników.

**Caller i efekty** działają bez zmian. Caller nie mówi imion, a „you require” podaje resztę drużyny. Momenty takie jak „Game won” dotyczą drużyny tak, jak dziś dotyczą gracza.

## Koniec legu, koniec meczu i Podsumowanie

- Karta „WINNER” pokazuje drużynę: nazwę, awatary i kafelki legów, średniej drużyny i checkoutu z imieniem gracza, który zamknął.
- [Podsumowanie meczu](UI.md#podsumowanie-meczu) ma na górze porównanie drużyn (te same wiersze co porównanie graczy, w X01 liczone tak, jakby drużyna była jednym graczem; w Cricket lotki i znaczniki drużyny to suma jej graczy), a pod nim tabelę [Wkładu](../GLOSSARY.md#wkład) graczy.

## Rematch i pamięć ustawień

- Rematch zachowuje drużyny i kolejność graczy w drużynach. Przy Random zaczyna następna drużyna, tak jak dziś następny gracz.
- Nowy mecz zapamiętuje lokalnie liczbę drużyn (tak jak `itdarts.bullOff`), ale nie podział. Przełącznik startuje z ostatnio wybraną wartością.

## Historia i lobby

Karta ostatniego meczu w lobby i lista meczów pokazują drużyny z wynikiem, np. „Ania, Ola & Ewa 3–1 Kuba & Marek”.

## Statystyki

- Z własnych Tur gracza liczą się normalnie: Average, 60+/80+/100+, Bust rate, Highest visit, Checkout %, tabela double i Highest checkout. Checkout liczy się temu, kto zamknął. W Cricket MPR, Tury z 3 … 9 Marks i White Horse liczą się z własnych Tur gracza, a tabela drużyn w podsumowaniu sumuje je po graczach ([STATYSTYKI.md](STATYSTYKI.md#cricket-tury-według-marks-i-white-horse)).
- Nie liczą się:
  - First 9, bo pierwsze trzy Tury gracza nie są początkiem legu;
  - Best leg, bo to lotki drużyny, a nie gracza;
  - winrate i head-to-head, bo wygrana drużyny nie jest wygraną 1 na 1.
- Mecz drużynowy liczy się do „liczby meczów” gracza na liście graczy.
- Rekordy biura X01: Highest visit i Highest checkout tak, Best leg nie. Rekordy Cricketa są tylko solo, więc mecz drużynowy ich nie dotyka.
