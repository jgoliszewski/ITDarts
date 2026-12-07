# Angielski tekst jest kluczem słownika, wspólnego dla silników, serwera i klienta

Polska wersja językowa (grilling 2026-12-07, [#17](https://github.com/jgoliszewski/ITDarts/issues/17)) korzysta z własnego słownika bez biblioteki: tekst w kodzie zostaje po angielsku i przechodzi przez `t('Take control first')`, a jedyny plik tłumaczeń `games/pl.ts` mapuje angielski tekst na polski. Typ `keyof typeof pl` sprawia, że `typecheck` pada, gdy `t()` nie ma polskiego odpowiednika. Słownik i funkcje `t()`/`tn()` leżą w `games/i18n.ts`, czyli w kodzie wspólnym dla silników gier, serwera i klienta. Język to jedna wartość w `settings`, rozsyłana w stanie: serwer ustawia ją w module przy starcie i przy zmianie, klient po każdym stanie. Zdania, które silnik składa ze zmiennych („Out at D5”, „Kuba and Anna lose a life”), powstają od razu w tym języku i idą w widoku jako gotowy tekst.

Odrzucone: klucze typu `menu.takeControl` z plikami `en.ts` i `pl.ts` (każdy z ok. 500 tekstów trzeba by nazwać, a testy sprawdzające angielskie napisy przepisać), biblioteka i18n (przy dwóch językach nie daje nic poza zależnością) oraz tłumaczenie wyłącznie w kliencie. To ostatnie było pierwszym wyborem, ale silniki składają ponad 100 zdań ze zmiennymi: każde musiałoby iść z serwera jako wzorzec z danymi, co zmienia kształt widoków wszystkich gier i kilkaset asercji w testach.

## Consequences

- Zmiana angielskiego tekstu zmienia klucz: wpis w `pl.ts` trzeba poprawić w tym samym commicie, inaczej `typecheck` pada.
- To samo angielskie słowo z dwoma polskimi znaczeniami dostaje dopisek kontekstu po kresce: `t('Out|bobs27')`.
- Silniki zależą od języka ustawionego w module. Testy silników go nie ustawiają, więc dalej sprawdzają angielski.
- Zmiana języka w trakcie meczu przelicza widok meczu na serwerze, bo trzyma on zdania w starym języku.
- Tekst zapisany raz na poziomie modułu (etykiety opcji, How to play, nazwy Wyzwalaczy) nie może przejść przez `t()` w miejscu definicji, bo zamroziłby język z chwili importu. Oznaczamy go `m('…')`, które typem wymusza wpis w `pl.ts`, a klient tłumaczy przy wyświetlaniu przez `tr()`. Etykieta bez `m()` (liczba, żargon) zostaje po angielsku.
- Błędy `UserError` serwer tłumaczy sam przez `t()`, bo zna język.
- Tekstów w języku nie zapisujemy w bazie: opis meczu i etykiety rekordów liczą się przy każdym wysłaniu stanu.
- Trzeci język to kolejny plik obok `pl.ts`; angielski zostaje językiem kodu.
