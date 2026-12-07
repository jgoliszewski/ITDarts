# Angielski tekst jest kluczem słownika, tłumaczy tylko klient

Polska wersja językowa (grilling 2026-12-07, [#17](https://github.com/jgoliszewski/ITDarts/issues/17)) korzysta z własnego słownika bez biblioteki: tekst w kodzie zostaje po angielsku i przechodzi przez `t('Take control first')`, a jedyny plik tłumaczeń `pl.ts` mapuje angielski tekst na polski. Typ `keyof typeof pl` sprawia, że `typecheck` pada, gdy `t()` nie ma polskiego odpowiednika. Serwer i silniki gier (`games/*`) zawsze produkują angielski, a klient tłumaczy przy wyświetlaniu; język to jedna wartość w `settings`, rozsyłana w stanie.

Odrzucone: klucze typu `menu.takeControl` z plikami `en.ts` i `pl.ts` (każdy z ok. 500 tekstów trzeba by nazwać, a testy sprawdzające angielskie napisy przepisać), biblioteka i18n (przy dwóch językach nie daje nic poza zależnością) oraz tłumaczenie po stronie serwera (silniki i ich testy musiałyby znać język).

## Consequences

- Zmiana angielskiego tekstu zmienia klucz: wpis w `pl.ts` trzeba poprawić w tym samym commicie, inaczej `typecheck` pada.
- To samo angielskie słowo z dwoma polskimi znaczeniami dostaje dopisek kontekstu po kresce: `t('Out|bobs27')`.
- Tekstu z serwera i z `games/*` (błędy `UserError`, etykiety opcji, How to play, nazwy Wyzwalaczy) typ nie widzi. Pilnuje go test, który przechodzi po tych tekstach i pada, gdy czegoś brakuje w `pl.ts`; w aplikacji brak tłumaczenia pokazuje angielski.
- Tekst ze zmienną idzie z serwera jako wzorzec, nie jako sklejone zdanie.
- Trzeci język to kolejny plik obok `pl.ts`; angielski zostaje językiem kodu.
