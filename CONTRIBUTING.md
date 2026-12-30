# Rozwój biblioteki

```sh
npm ci
npm run check        # wszystko to, co sprawdza CI: lint, typy, testy, paczka
npm run lint:fix     # formatowanie i automatyczne poprawki
npm run fake-librus  # fałszywy Librus pod http://localhost:4000/uczen_index (Node >= 22.18)
```

`lib/` to wynik kompilacji `src/` i nie trafia do repozytorium.

## Standardy kodu

1. **Zgodność wstecz.** Metody, ich wyniki i błędy to publiczne API. Świadoma zmiana zachowania wymaga testu i odpowiedniej wersji. Pliki wewnątrz `lib/` nie są publiczne.
2. **Styl** wyznacza ESLint z konfiguracją [antfu](https://github.com/antfu/eslint-config) i dodatkowymi regułami: klamry są zawsze, deklaracje, bloki i `return` rozdziela pusta linia, typy są na końcu pliku, a klasy, metody i funkcje w `src/` mają JSDoc. Wyłączenie reguły wymaga komentarza z powodem.
3. **Typy** są ścisłe: bez `any`. Asercje (`!`, `as`) tylko tam, gdzie zmiana strony Librusa ma skończyć się wyjątkiem, albo gdy TypeScript nie może czegoś wiedzieć. Typy publiczne trafiają do `types.ts` modułu i są eksportowane z `src/index.ts`.
4. **Zależności** produkcyjne to `axios`, `cheerio` i `tough-cookie`. Nowa wymaga uzasadnienia, dlaczego nie wystarczy Node.
5. **Bezpieczeństwo:** hasło i ciasteczka wysyłamy wyłącznie przez HTTPS do hostów Librusa, a adresy pochodzące ze stron i przekierowań najpierw sprawdzamy. Haseł nie wypisujemy ani nie trzymamy w publicznych polach.
6. **Komentarze** tłumaczą, dlaczego coś jest zrobione, a nie co robi kod. Kod i komentarze są po angielsku.

## Struktura

- `src/index.ts` – publiczne eksporty, a `src/librus.ts` – klasa `Librus`,
- `src/auth` – logowanie: `AuthorizationFlow` przechodzi przez strony, a `Session` decyduje, kiedy to zrobić,
- `src/modules` – folder na każdy moduł API (`absence`, `calendar`, `homework`, `inbox`, `info`). Trzyma wszystko, czego używa tylko ten moduł: klasę z metodami, `types.ts`, parsery i funkcje pomocnicze. Na zewnątrz wystawia `index.ts`,
- `src/http` – klient HTTP i ciasteczka,
- `src/types`, `src/utils` – tylko to, z czego korzysta kilka modułów.

Nowy kod zaczyna w folderze modułu, a do wspólnych folderów trafia, gdy potrzebuje go drugi moduł. Typ używany w jednym pliku zostaje na jego końcu.

Stan i zależności trzymamy w małych klasach, a przekształcenia bez stanu piszemy jako funkcje.

## Testy

Testy nigdy nie łączą się z prawdziwym Librusem. `test/fake-librus` to lokalny serwer udający Synergię, logowanie OAuth i serwer załączników; połączenia z `*.librus.pl` trafiają do niego, a każde inne kończy się błędem. Strony są odtworzone na podstawie selektorów z kodu, a dane w nich zmyślone.

- `test/contract` – zachowanie każdej metody: wyniki, błędy i wysyłane żądania. `unexpected-pages.test.ts` trzyma w snapshocie reakcje na puste strony, błędy HTTP i przekierowania, więc zmianę snapshotu trzeba uzasadnić,
- `test/docs.test.ts` – sprawdza, czy przykłady i wyniki z README zgadzają się z rzeczywistymi, a README i skill opisują każdą metodę,
- pozostałe – leniwe logowanie i sposób ładowania paczki.

Zmiana parsera zaczyna się od testu, a nowy wariant strony od dodania go do `test/fake-librus/pages.ts`. Nie wklejaj tam prawdziwych danych.

## Review

Agent [`code-reviewer`](.claude/agents/code-reviewer.md) sprawdza zmiany według tych zasad. W Claude Code wystarczy poprosić: „użyj agenta code-reviewer”.

## Wydanie

Actions → **Release** → *Run workflow* na `master` i wybór `patch`, `minor` lub `major`. Workflow uruchamia CI, podbija wersję, taguje, publikuje na npm i tworzy release na GitHubie. Jeśli zawiedzie sama publikacja, użyj *Re-run failed jobs*.

Jednorazowa konfiguracja:

- npmjs.com → librus-api → Settings → Trusted Publisher: GitHub Actions, repozytorium `Mati365/librus-api`, workflow `release.yml`, environment `npm`, a w *Allowed actions* zaznaczone `npm publish` (domyślnie jest tylko `npm stage publish` i publikacja kończy się błędem 403),
- GitHub → Settings → Environments: `npm` (opcjonalnie z wymaganym zatwierdzeniem),
- jeśli `master` jest chroniony, pozwól `github-actions[bot]` na push.
