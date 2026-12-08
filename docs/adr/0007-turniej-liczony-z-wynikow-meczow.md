# Turniej liczony z wyników meczów

Turniej zapisujemy w bazie jako osobny byt: tabela `tournaments` (nazwa, format, gra, opcje, opcje finału, status, daty) i `tournament_players` (uczestnik: Gracz albo Gość, rozstawienie, data wycofania, flaga zwycięzcy `won`, bo przy „Shared” zwycięzców jest kilku). Mecz turniejowy to zwykły wiersz w `matches` z polami `tournament_id` i `tournament_slot` (miejsce w drabince albo para w lidze). Drabinki, tabeli, listy gotowych meczów i walkowerów nie zapisujemy. Liczy je czysta funkcja w `games/tournament.ts` z turnieju, uczestników i wyników meczów. Walkower to wycofanie uczestnika, nie fikcyjny mecz.

Odrzuciliśmy zapis drabinki jako stanu (kto z kim, kto awansował). Każda poprawka (wycofanie, przerwany mecz, zamiana przed startem) musiałaby wtedy aktualizować dwa miejsca, a stan mógłby się rozjechać z meczami. Odrzuciliśmy też turniej jako Log zdarzeń ([ADR 0004](0004-log-zdarzen-i-sqlite.md)): wyniki meczów są już w bazie, a turniej ma za mało własnych zdarzeń, żeby log się opłacał.

## Consequences

- Log zdarzeń z ADR 0004 dalej dotyczy tylko bieżącego meczu. `live_match` dostaje `tournament_id` i `tournament_slot`, żeby mecz po restarcie serwera wiedział, do którego turnieju należy.
- Mecz turniejowy ma wynik tylko ze statusem `finished`. Mecz zakończony przez End match nie liczy się do turnieju i para wraca na listę gotowych.
- Mecz w statystykach nie różni się od zwykłego. Statystyki nie muszą znać turniejów, poza licznikiem „Tournaments won”.
- Zmiana reguł (np. tie-breaków w lidze) działa wstecz na wszystkie turnieje, bo tabela jest liczona na nowo.
- Usunięcie turnieju nie usuwa jego meczów: `tournament_id` zostaje wyzerowany, a mecze zostają w statystykach.
