// Polish for every UI text (docs/UI.md, Język). The key is the English text as written in the code; a counted text has
// three forms: one, few (2–4), many. Stays English: game names, darts jargon (bust, checkout, double out, leg, set, bull,
// treble, takeout, Co-op, Versus, PB, Caller) and dart labels (T20). Imperative mood, no forms that depend on gender.
import { gamesA } from './pl/gamesA.ts';
import { gamesB } from './pl/gamesB.ts';
import { lobby } from './pl/lobby.ts';
import { match } from './pl/match.ts';
import { server } from './pl/server.ts';
import { stats } from './pl/stats.ts';

export type Entry = string | readonly [one: string, few: string, many: string];

const base = {
  // ---------- shared ----------
  'Cancel': 'Anuluj',
  'Close': 'Zamknij',
  'Something went wrong': 'Coś poszło nie tak',
  '{n} player': ['{n} gracz', '{n} gracze', '{n} graczy'],
  'Out|bobs27': 'Odpada',
  '{n} s ago': '{n} s temu',
  '{n} min ago': '{n} min temu',
  '{n} h ago': '{n} godz. temu',
  '{n} d ago': '{n} dni temu',

  // ---------- App.tsx: menu and dialogs ----------
  'Menu': 'Menu',
  'Mute': 'Wycisz',
  'Unmute': 'Włącz dźwięk',
  'Volume': 'Głośność',
  '{n} percent': '{n} procent',
  'Muted': 'Wyciszone',
  'On': 'Wł.',
  'Off': 'Wył.',
  'Sound and light': 'Dźwięk i światło',
  'Sounds': 'Dźwięki',
  'Caller': 'Caller',
  'LEDs': 'Ledy',
  'All effects and LED rules': 'Wszystkie efekty i reguły ledów',
  'This match': 'Ten mecz',
  'Big screen': 'Duży ekran',
  'This device': 'To urządzenie',
  'How to play': 'Jak grać',
  'Show QR': 'Pokaż QR',
  'On the big screen': 'Na dużym ekranie',
  'Take control': 'Przejmij sterowanie',
  'Become the pilot': 'Steruj meczem stąd',
  'Players': 'Gracze',
  'Stats and records': 'Statystyki i rekordy',
  'Effects': 'Efekty',
  'Theme': 'Motyw',
  'Dark': 'Ciemny',
  'Light': 'Jasny',
  'Language': 'Język',
  'Report a bug': 'Zgłoś błąd',
  'End match': 'Zakończ mecz',
  'Close app': 'Zamknij aplikację',
  'Bug reported. Thanks!': 'Błąd zgłoszony. Dzięki!',
  'Send': 'Wyślij',
  'What went wrong? The match so far is saved with the report.': 'Co poszło nie tak? Dotychczasowy mecz zapisze się razem ze zgłoszeniem.',
  'Bug description': 'Opis błędu',
  'End this match?': 'Zakończyć ten mecz?',
  'Keep playing': 'Graj dalej',
  'Discard': 'Odrzuć',
  'Save to stats': 'Zapisz do statystyk',
  "Save ends the game: the most checkouts wins, and the darts go into everyone's stats. Discard removes the match completely.":
    'Zapis kończy grę: wygrywa najwięcej checkoutów, a lotki trafiają do statystyk wszystkich. Odrzucenie usuwa mecz całkowicie.',
  "Save ends the game: the most points wins, and the darts go into everyone's stats, but not into the records. Discard removes the match completely.":
    'Zapis kończy grę: wygrywa najwięcej punktów, a lotki trafiają do statystyk wszystkich, ale nie do rekordów. Odrzucenie usuwa mecz całkowicie.',
  "Save ends the game: the best score of those still in wins, and the darts go into everyone's stats, but not into the records. Discard removes the match completely.":
    'Zapis kończy grę: wygrywa najlepszy wynik z tych, którzy zostali w grze, a lotki trafiają do statystyk wszystkich, ale nie do rekordów. Odrzucenie usuwa mecz całkowicie.',
  "The match isn't finished. Save keeps the darts in everyone's stats without a win or loss. Discard removes the match completely.":
    'Mecz nie jest skończony. Zapis zostawia lotki w statystykach wszystkich, bez wygranej i przegranej. Odrzucenie usuwa mecz całkowicie.',
  'Close the app?': 'Zamknąć aplikację?',
  'This closes the kiosk and stops the server. Start it again with start.bat.': 'To zamyka kiosk i zatrzymuje serwer. Uruchom go ponownie przez start.bat.',
  '{who} took control': '{who} steruje teraz meczem',
  'Take back': 'Odbierz',
  'Match resumed after a restart': 'Mecz wznowiony po restarcie',
  'Lost connection to ITDarts · reconnecting…': 'Brak połączenia z ITDarts · łączę ponownie…',
  'Loading…': 'Wczytuję…',
  'Connecting to ITDarts…': 'Łączę z ITDarts…',
  'Connection lost': 'Utracono połączenie',
  'Not connected to ITDarts': 'Brak połączenia z ITDarts',

  // ---------- server errors (server/*.ts, UserError) ----------
  'Take control first': 'Najpierw przejmij sterowanie',
} as const satisfies Record<string, Entry>;

export const pl = { ...base, ...gamesA, ...gamesB, ...server, ...lobby, ...match, ...stats };
