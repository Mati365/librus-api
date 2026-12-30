# librus-api

[![npm](https://img.shields.io/npm/v/librus-api.svg?style=flat)](https://www.npmjs.com/package/librus-api)
[![License](https://img.shields.io/badge/license-MIT-green.svg?style=flat)](LICENSE)

Nieoficjalny klient dziennika elektronicznego Librus Synergia dla Node.js. Loguje się na konto ucznia lub rodzica i zwraca oceny, plan lekcji, wiadomości, nieobecności i zadania jako zwykłe obiekty.

> [!WARNING]
> Biblioteka nie jest produktem firmy Librus ani nie jest z nią powiązana. Działa jak przeglądarka i odczytuje strony HTML, co może być niezgodne z [regulaminem Synergii](https://synergia.librus.pl/regulamin), w szczególności z zakazem systematycznego pobierania danych.
>
> Służy wyłącznie do prywatnego i edukacyjnego użytku na własnym koncie. Nie używaj jej komercyjnie, do botów, monitoringu klas ani scrapingu na dużą skalę i szanuj limity serwerów. Robisz to na własne ryzyko: autor nie odpowiada za blokadę konta, utratę danych ani inne konsekwencje.

## Spis treści

- [Szybki start](#szybki-start)
- [Logowanie](#logowanie)
- [Metody](#metody)
  - [Oceny i konto](#oceny-i-konto): `client.info`
  - [Plan lekcji i terminarz](#plan-lekcji-i-terminarz): `client.calendar`
  - [Wiadomości i ogłoszenia](#wiadomości-i-ogłoszenia): `client.inbox`
  - [Nieobecności](#nieobecności): `client.absence`
  - [Zadania domowe](#zadania-domowe): `client.homework`
- [Błędy i brak danych](#błędy-i-brak-danych)
- [Opcje](#opcje)
- [TypeScript](#typescript)
- [Dla asystentów AI](#dla-asystentów-ai)

## Szybki start

Potrzebujesz Node.js 20.18.1 lub nowszego.

```sh
npm install librus-api
```

```js
import Librus from 'librus-api'

const client = Librus.withCredentials('login', 'hasło')

console.log(await client.info.getLuckyNumber()) // 17
```

Paczka jest modułem ESM. Zapisz kod w pliku `.mjs` albo ustaw `"type": "module"` w `package.json`. W projekcie CommonJS użyj `const { Librus } = await import('librus-api')`.

Wszystkie metody zwracają `Promise`. W przykładach poniżej `client` to klient utworzony jak wyżej, a dane są zmyślone i skrócone.

## Logowanie

`Librus.withCredentials(login, hasło)` loguje się samo przy pierwszym wywołaniu. Jeśli ma ono być szybsze, zaloguj się wcześniej:

```js
await client.authorize()
```

Możesz też podać dane dopiero przy logowaniu:

```js
const client = new Librus()

await client.authorize('login', 'hasło')
```

Gdy sesja wygaśnie, klient sam zaloguje się ponownie i powtórzy wywołanie. W tym celu trzyma login i hasło w pamięci.

## Metody

Kliknij opis metody, żeby zobaczyć przykład i wynik.

### Oceny i konto

#### `info.getGrades()`

<details>
<summary>Oceny ze wszystkich przedmiotów.</summary>

<br />

```js
await client.info.getGrades()
```

```json5
[
  {
    name: 'Język polski',
    semester: [
      {
        grades: [
          {
            id: 101,
            info: 'Kategoria: Sprawdzian\nData: 2026-10-01 (czw.)\nNauczyciel: Kowal Jan',
            value: '5'
          }
        ],
        tempAverage: 4.5,
        average: 4.75
      },
      { grades: [{ id: 104, info: '', value: 'np' }], tempAverage: NaN, average: 3.2 }
    ],
    tempAverage: 4.33,
    average: 4.4
  }
]
```

`semester[0]` to pierwszy okres, a `semester[1]` drugi. `semester[2]` i `semester[3]` to oceny z dalszych kolumn tabeli, zależnych od szkoły, np. klasyfikacyjne. Pola `tempAverage` i `average` obok `semester` dotyczą całego roku. Brak średniej to `NaN`.

Ocena, którą później poprawiono, ma dodatkowo `corrected: true`. Oceny opisowe bez szczegółów mają `id` równe `NaN`.

</details>

#### `info.getPointGrades()`

<details>
<summary>Oceny punktowe, jeśli szkoła ich używa.</summary>

<br />

Każdy przedmiot ma pola `name`, `semester` i `result`. `semester` to dwa okresy, a w każdym są `grades`, takie jak w `getGrades()`, i `result`. `result` to wynik w postaci pokazanej przez Librusa albo `null`.

```js
const subjects = await client.info.getPointGrades()
```

</details>

#### `info.getGrade(id)`

<details>
<summary>Szczegóły oceny o <code>id</code> z <code>getGrades()</code>.</summary>

<br />

Szczegóły oceny punktowej pobiera `info.getPointGrade(id)`, a wynik ma te same pola.

```js
await client.info.getGrade(101)
```

```json5
{
  grade: '5',
  category: 'Sprawdzian',
  date: '2026-10-01 (czw.)',
  teacher: 'Kowal Jan',
  lesson: 'Język polski',
  inAverage: true,
  multiplier: '3',
  user: 'Kowal Jan',
  comment: 'Bardzo dobrze\nTak trzymaj'
}
```

`inAverage` mówi, czy ocena liczy się do średniej, a `multiplier` to jej waga. Oba pola występują tylko przy niektórych ocenach.

</details>

#### `info.getAccountInfo()`

<details>
<summary>Dane ucznia i konta.</summary>

<br />

```js
await client.info.getAccountInfo()
```

```json5
{
  student: { nameSurname: 'Jan Testowy', class: '7 b', index: '14', educator: 'Żółć Ewa' },
  account: { nameSurname: 'Anna Testowa', login: '1234567r' }
}
```

</details>

#### `info.getNotifications()`

<details>
<summary>Liczniki nowości z górnego menu.</summary>

<br />

```js
await client.info.getNotifications()
```

```json5
{ grades: 3, absence: 12, inbox: 1, announcements: 0, calendar: 4, homework: 0 }
```

</details>

#### `info.getLuckyNumber()`

<details>
<summary>Szczęśliwy numerek albo <code>0</code>, gdy go nie ma.</summary>

<br />

```js
await client.info.getLuckyNumber()
```

```json5
17
```

</details>

### Plan lekcji i terminarz

#### `calendar.getTimetable(od?, do?)`

<details>
<summary>Plan lekcji na podany tydzień, od poniedziałku do niedzieli.</summary>

<br />

Bez dat zwraca bieżący tydzień.

```js
await client.calendar.getTimetable('2026-01-05', '2026-01-11')
```

```json5
{
  hours: ['08:00 - 08:45', '08:55 - 09:40'],
  table: {
    Tuesday: [
      {
        subject: 'Fizyka',
        teacher: 'Newton Izaak',
        room: '7',
        time: '08:00 - 08:45',
        cancelled: true,
        flag: 'odwołane',
        original: null
      },
      null // wolna godzina
    ],
    Wednesday: [
      {
        subject: 'Historia',
        teacher: 'Długosz Jan',
        room: '3 A',
        time: '08:00 - 08:45',
        cancelled: false,
        flag: 'zastępstwo, przesunięcie',
        original: { subject: 'Chemia', teacher: 'Skłodowska Maria', room: '8', time: '08:00 - 08:45' }
      }
    ]
  }
}
```

- Dni to `Monday`, `Tuesday`, …, `Sunday`. Lekcje są w tej samej kolejności co `hours`.
- `cancelled` oznacza lekcję przekreśloną.
- `flag` to etykieta z Librusa albo `null`.
- `original` to lekcja, którą zastąpiono, albo `null`.
- `groups` występuje, gdy klasa jest podzielona na grupy, i zawiera wszystkie lekcje z tej godziny.

</details>

#### `calendar.getCalendar(miesiąc?, rok?)`

<details>
<summary>Wpisy z terminarza, pogrupowane po dniach.</summary>

<br />

Dni bez wpisów są pominięte. Miesiące liczą się od 1, a domyślny jest bieżący.

```js
await client.calendar.getCalendar(2, 2026)
```

```json5
[
  [
    {
      id: 7001,
      day: '2026-02-02',
      info: 'Nauczyciel: Kowal Jan\nOpis: rozdział 1 & 2\nData dodania: 2026-01-01',
      title: 'Nr lekcji: 2\nJęzyk polski, Sprawdzian\nSala: 12'
    }
  ],
  [{ id: -1, day: '2026-02-13', title: 'Dzień wolny' }]
]
```

`id: -1` oznacza wpis bez szczegółów. `info` może mieć wartość `undefined`.

</details>

#### `calendar.getEvent(id)`

<details>
<summary>Szczegóły wpisu z terminarza.</summary>

<br />

Pola, których Librus nie pokazuje, są pominięte.

```js
await client.calendar.getEvent(7001)
```

```json5
{
  lesson: 'Język polski', // to samo co subject
  date: '2026-02-02',
  lessonNumber: '2',
  teacher: 'Kowal Jan',
  type: 'Sprawdzian',
  subject: 'Język polski',
  room: '12',
  description: 'Rozdział 1\nRozdział 2\nStrony 5-10',
  added: '2026-01-01 10:00:00'
}
```

Dla nieobecności nauczyciela podaj `true` jako drugi argument:

```js
await client.calendar.getEvent(7002, true)
```

```json5
{ teacher: 'Nowak Zofia', range: '2026-02-02 - 2026-02-04', added: '2026-01-30' }
```

</details>

### Wiadomości i ogłoszenia

#### `inbox.listInbox(folder, strona?)`

<details>
<summary>Lista wiadomości w folderze: <code>5</code> to odebrane, a <code>6</code> wysłane.</summary>

<br />

```js
await client.inbox.listInbox(5)
```

```json5
[
  {
    id: 9001,
    user: 'Kowal Jan (Nauczyciel)',
    title: 'Wycieczka & zgoda',
    date: '2026-01-05 12:00:00',
    read: false,
    hasAttachments: true
  }
]
```

Jedno wywołanie zwraca jedną stronę listy, domyślnie pierwszą, z najnowszymi wiadomościami. Za ostatnią stroną wynik to `[]`.

</details>

#### `inbox.getMessage(folder, id)`

<details>
<summary>Treść wiadomości i lista załączników.</summary>

<br />

```js
await client.inbox.getMessage(5, 9001)
```

```json5
{
  title: 'Wycieczka & zgoda',
  url: 'wiadomosci/1/5/9001',
  id: 9001,
  folderId: 5,
  date: '2026-01-05 12:00:00',
  user: 'Kowal Jan (Nauczyciel)', // pusty dla wysłanych
  content: 'Dzień dobry,\nproszę o zgodę.',
  html: ' Dzień dobry,<br>proszę o <b>zgodę</b>. ',
  read: false,
  files: [{ name: 'zgoda.pdf', path: 'wiadomosci/pobierz_zalacznik/9001/1' }]
}
```

`content` to czysty tekst, a `html` zachowuje formatowanie.

</details>

#### `inbox.getFile(path)`

<details>
<summary>Załącznik jako strumień do odczytu.</summary>

<br />

Ścieżkę weź z `files`.

```js
import { createWriteStream } from 'node:fs'
import { basename } from 'node:path'
import { pipeline } from 'node:stream/promises'

const message = await client.inbox.getMessage(5, 9001)

for (const { name, path } of message.files) {
  const file = await client.inbox.getFile(path)

  await pipeline(file, createWriteStream(basename(name)))
}
```

</details>

#### `inbox.listReceivers()`

<details>
<summary>Osoby, do których możesz napisać, według typu.</summary>

<br />

```js
await client.inbox.listReceivers()
```

```json5
{
  wychowawca: [{ id: 1001, user: 'Żółć Ewa', type: 'wychowawca' }],
  nauczyciel: [{ id: 1002, user: 'Kowal Jan', type: 'nauczyciel' }],
  bibliotekarz: [],
  sekretariat: [{ id: 1004, user: 'Sekretariat', type: 'sekretariat' }],
  admin: [{ id: 1005, user: 'Administrator', type: 'admin' }],
  rodzic: [{ id: 1006, user: 'Testowa Anna', type: 'rodzic' }]
}
```

Klucza `rodzic` nie ma, gdy nie udało się ustalić klasy.

</details>

#### `inbox.sendMessage(odbiorcy, tytuł, treść)`

<details>
<summary>Wysyła wiadomość.</summary>

<br />

Odbiorca to `id` z `listReceivers()` albo tablica takich `id`.

```js
await client.inbox.sendMessage([1002, 1003], 'Tytuł', 'Treść')
```

```json5
'Wiadomość została wysłana'
```

</details>

#### `inbox.removeMessage(id)`

<details>
<summary>Usuwa wiadomość.</summary>

<br />

```js
await client.inbox.removeMessage(9002)
```

```json5
'Wiadomość została usunięta'
```

</details>

#### `inbox.listAnnouncements()`

<details>
<summary>Ogłoszenia szkolne.</summary>

<br />

```js
await client.inbox.listAnnouncements()
```

```json5
[{ title: 'Dzień "otwarty"', user: 'Dyrektor', date: '2026-01-02', content: 'Zapraszamy!\nOd 10.' }]
```

</details>

### Nieobecności

#### `absence.getAbsences()`

<details>
<summary>Dni z listy frekwencji: pod kluczem <code>0</code> pierwszy okres, a pod <code>1</code> drugi.</summary>

<br />

Okresu bez wpisów nie ma w wyniku.

```js
await client.absence.getAbsences()
```

```json5
{
  "0": [
    {
      date: '2025-10-05 (śr.)',
      table: [{ type: 'u', id: 503 }],
      info: ['0', '0', '1', '0', '0']
    }
  ],
  "1": [
    {
      date: '2026-03-02 (pn.)',
      table: [{ type: 'nb', id: 501 }, null, { type: 'sp', id: 502 }],
      info: ['1', '1', '0', '0', '0']
    }
  ]
}
```

`table` to kolejne lekcje, a `null` oznacza lekcję bez wpisu. `info` to pięć ostatnich kolumn tabeli z Librusa.

</details>

#### `absence.getAbsence(id)`

<details>
<summary>Szczegóły jednego wpisu.</summary>

<br />

Pole `category` nie zawsze występuje.

```js
await client.absence.getAbsence(501)
```

```json5
{
  type: 'nieobecność',
  category: 'uspr.',
  date: '2026-03-02 (pn.)',
  subject: 'Fizyka',
  lessonHour: '3',
  teacher: 'Newton Izaak',
  trip: true,
  addedBy: 'Newton Izaak'
}
```

</details>

### Zadania domowe

#### `homework.listSubjects()`

<details>
<summary>Przedmioty, po których można filtrować zadania.</summary>

<br />

```js
await client.homework.listSubjects()
```

```json5
[
  { id: -1, name: '-- wszystkie --' },
  { id: 24374, name: 'Matematyka' }
]
```

</details>

#### `homework.listHomework(przedmiot, od, do)`

<details>
<summary>Zadania z podanego okresu. <code>-1</code> oznacza wszystkie przedmioty.</summary>

<br />

```js
await client.homework.listHomework(-1, '2026-01-01', '2026-01-31')
```

```json5
[
  {
    id: 8001,
    subject: 'Matematyka',
    user: 'Nowak Zofia',
    title: 'Ułamki',
    type: 'Praca domowa',
    from: '2026-01-10',
    to: '2026-01-17',
    status: 'wykonane'
  }
]
```

</details>

#### `homework.getHomework(id)`

<details>
<summary>Treść zadania.</summary>

<br />

```js
await client.homework.getHomework(8001)
```

```json5
{
  user: 'Nowak Zofia',
  title: 'Ułamki',
  type: 'Praca domowa',
  from: '2026-01-10',
  to: '2026-01-17',
  content: 'Zadanie 1\nZadanie 2'
}
```

</details>

## Błędy i brak danych

| Sytuacja | Wynik |
| --- | --- |
| Zły login lub hasło | Błąd z `error.response.status === 403`. Kolejne wywołania zwracają go bez ponownego logowania, żeby nie zablokować konta. Nową próbę zaczyna `authorize()` |
| Błąd serwera, sieci lub przekroczony czas | Błąd [axiosa](https://axios-http.com/docs/handling_errors) |
| Szczegóły nieistniejącej oceny, wiadomości, wydarzenia lub zadania | `0` |
| Szczegóły nieistniejącej nieobecności | Błąd `TypeError` |
| Nieudane ponowne logowanie po wygaśnięciu sesji | Taki sam błąd jak przy logowaniu |
| Klient bez danych logowania albo strona niedostępna dla konta | Zwykle puste listy, `0` albo puste pola, **bez błędu** |

Jeśli niespodziewanie dostajesz puste wyniki, sprawdź, czy konto widzi daną stronę w przeglądarce.

## Opcje

```js
const client = Librus.withCredentials('login', 'hasło', {
  requestTimeout: 30000,
})
```

| Opcja | Domyślnie | Maksimum | Znaczenie |
| --- | --- | --- | --- |
| `requestTimeout` | `30000` | `120000` | Limit czasu jednego żądania w ms |
| `filePollAttempts` | `10` | `100` | Ile razy sprawdzać, czy załącznik jest gotowy |
| `filePollDelay` | `500` | `60000` | Przerwa między sprawdzeniami w ms |

Te same opcje przyjmuje `new Librus(undefined, opcje)`.

## TypeScript

Typy są w paczce, a typy wyników importuje się po nazwie, np. `Message` czy `Timetable`.

```ts
import type { InboxEntry } from 'librus-api'

function unread(messages: InboxEntry[]): InboxEntry[] {
  return messages.filter(({ read }) => !read)
}
```

## Dla asystentów AI

Repozytorium zawiera [skill](skills/librus-api/SKILL.md), dzięki któremu asystent zna API i jego pułapki. Jest też w paczce npm, więc w Claude Code wystarczy skopiować go do projektu:

```sh
mkdir -p .claude/skills
cp -r node_modules/librus-api/skills/librus-api .claude/skills/
```

Innym asystentom wskaż plik `node_modules/librus-api/skills/librus-api/SKILL.md`.

## Rozwój

Uruchamianie, testy, standardy kodu i wydawanie opisuje [CONTRIBUTING.md](CONTRIBUTING.md).

## Licencja

[MIT](LICENSE)
