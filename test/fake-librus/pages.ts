/**
 * HTML served by the fake Librus. The markup is modelled on the structure that
 * the scrapers rely on; all people, ids and marks are made up.
 */

export function layout(content: string, title = 'Synergia'): string {
  return `<!DOCTYPE html>
<html lang="pl">
<head><meta charset="utf-8"><title>${title}</title></head>
<body>
<div id="header"><div id="graphic-menu"><ul>
  <li><a href="/rodzic/index">Start</a></li>
  <li><a href="/przegladaj_oceny/uczen">Oceny <span class="circle">3</span></a></li>
  <li><a href="/przegladaj_nb/uczen">Frekwencja <span class="circle">12</span></a></li>
  <li><a href="/wiadomosci">Wiadomości <span class="circle">1</span></a></li>
  <li><a href="/ogloszenia">Ogłoszenia</a></li>
  <li><a href="/terminarz">Terminarz <span class="circle"> 4 </span></a></li>
  <li><a href="/moje_zadania">Zadania domowe</a></li>
</ul></div></div>
<div id="body"><div class="container"><div class="container-background">
${content}
</div></div></div>
<div id="footer">&copy; Librus (fake)</div>
</body>
</html>`
}

export const startPage = layout(`<h2>Witaj</h2><span class="luckyNumber">Szczęśliwy numerek: <b>17</b></span>`)

export const accountPage = layout(`
<table class="decorated big center form"><tbody>
  <tr class="line0"><th>Imię i nazwisko ucznia</th><td>Jan Testowy</td></tr>
  <tr class="line1"><th>Klasa</th><td> 7 b </td></tr>
  <tr class="line0"><th>Nr w dzienniku</th><td> 14 </td></tr>
  <tr class="line1"><th>Wychowawca</th><td>
     Żółć Ewa </td></tr>
  <tr class="line0"><th>Szkoła</th><td>SP nr 0</td></tr>
  <tr class="line1"><th colspan="2">Konto</th></tr>
  <tr class="line0"><th>Imię i nazwisko</th><td> Anna Testowa </td></tr>
  <tr class="line1"><th>Login</th><td> 1234567r </td></tr>
</tbody></table>`)

// --- grades -------------------------------------------------------------------

function box(id: number, value: string, title: string): string {
  return `<span class="grade-box" style="background-color:#ccc"><a class="ocena" href="/przegladaj_oceny/szczegoly/${id}" title="${title}">${value}</a></span>`
}

export const gradesPage = layout(`
<table class="decorated stretch"><thead><tr><td>Oceny opisowe</td></tr></thead>
  <tbody><tr class="line0"><td></td><td>Nie ta tabela</td></tr></tbody></table>
<table class="decorated stretch">
<thead><tr><td></td><td>Przedmiot</td><td colspan="4">Okres 1</td><td colspan="3">Okres 2</td><td colspan="2">Koniec roku</td></tr></thead>
<tbody>
<tr class="line0">
  <td><img src="/images/tree_colapsed.png"></td><td> Język polski </td>
  <td>${box(101, '5', 'Kategoria: Sprawdzian&lt;br&gt;Data: 2026-10-01 (czw.)&lt;br /&gt;Nauczyciel: Kowal Jan')}
      <span>[${box(102, '1*', 'Kategoria: Kartkówka&lt;br/&gt;Waga: 1')}${box(103, ' 4+ ** ', 'Poprawa')}]</span></td>
  <td>4.50</td><td>4,75</td>
  <td>${box(104, 'np', '')}</td>
  <td>-</td><td>3.2</td><td>4.33</td><td>4.40</td><td>-</td>
</tr>
<tr class="line1" name="przedmioty_1"><td></td><td>Wiersz szczegółów (pomijany)</td></tr>
<tr class="line1">
  <td></td><td>Matematyka &amp; logika</td>
  <td>Brak ocen</td><td>-</td><td>-</td><td>Brak ocen</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td>
</tr>
<tr class="line0"><td></td><td>   </td><td>pusty przedmiot</td></tr>
<tr class="line1 bolded"><td></td><td>Zachowanie</td>
  <td><span class="grade-box"><a>wz</a></span><span class="grade-box">bez linku</span></td></tr>
<tr class="other"><td></td><td>Inna klasa wiersza</td></tr>
</tbody></table>`)

// Based on a row from https://github.com/procaktomasz/LibrusSynergiaHA/issues/22, with made up values.
export const pointGradesPage = layout(`
<table class="decorated stretch"><tbody>
<tr class="line0"><td class="center micro screen-only"><img src="/images/tree_colapsed.png" id="przedmioty_OP_96760_node"></td>
  <td>Wychowanie fizyczne</td>
  <td><span class="grade-box"><a title="Kategoria: Aktywność (0-100)&lt;br&gt;Licz do wyniku: TAK" href="/przegladaj_oceny_punktowe/szczegoly/201">80</a></span></td>
  <td class="center"> 80% </td><td>Brak ocen</td><td class="center"> - </td><td class="center"> - </td></tr>
<tr class="line1" name="przedmioty_OP_all" id="przedmioty_OP_96760" style="display: none;"><td><img id="przedmioty_OP_x"></td><td colspan="9"></td></tr>
</tbody></table>`)

function row(key: string, value: string, index: number): string {
  return `<tr class="line${index % 2}"><th>${key}</th><td>${value}</td></tr>`
}

export function detailsTable(rows: readonly (readonly [string, string])[], classes = 'decorated medium center'): string {
  return layout(`<table class="${classes}"><thead><tr><td colspan="2">Szczegóły</td></tr></thead><tbody>
${rows.map(([key, value], index) => row(key, value, index)).join('\n')}
</tbody></table>`)
}

const ACTIVE = '<img src="/images/aktywne.png" alt="tak">'
const INACTIVE = '<img src="/images/nieaktywne.png" alt="nie">'

export const gradeRows = {
  full: [
    ['Ocena', ' 5 '],
    ['Kategoria', 'Sprawdzian'],
    ['Data', '2026-10-01 (czw.)'],
    ['Nauczyciel', 'Kowal Jan'],
    ['Lekcja', 'Język polski'],
    ['Licz do średniej', ACTIVE],
    ['Waga', '3'],
    ['Dodał', 'Kowal Jan'],
    ['Komentarz', 'Bardzo <b>dobrze</b><br>Tak trzymaj'],
  ],
  inactive: [
    ['Ocena', '2'],
    ['Kategoria', 'Aktywność'],
    ['Data', '2026-10-02'],
    ['Nauczyciel', 'Kowal Jan'],
    ['Lekcja', 'Język polski'],
    ['Licz do średniej', INACTIVE],
    ['Waga', '1'],
    ['Dodał', 'Kowal Jan'],
    ['Komentarz', ''],
  ],
  noMultiplier: [
    ['Ocena', '4'],
    ['Kategoria', 'Odpowiedź'],
    ['Data', '2026-10-03'],
    ['Nauczyciel', 'Nowak Zofia'],
    ['Lekcja', 'Matematyka'],
    ['Licz do średniej', ACTIVE],
    ['Dodał', 'Nowak Zofia'],
    ['Komentarz', 'ok'],
  ],
  minimal: [
    ['Ocena', '-'],
    ['Kategoria', 'Zeszyt'],
    ['Data', '2026-10-04'],
    ['Nauczyciel', 'Nowak Zofia'],
    ['Lekcja', 'Matematyka'],
    ['Dodał', 'Nowak Zofia'],
    ['Komentarz', 'brak zeszytu'],
  ],
} satisfies Record<string, [string, string][]>

// --- absences -----------------------------------------------------------------

function absence(id: number, type: string): string {
  return `<p class="box" style="background-color:#fff"><a class="ocena" href="javascript:void(0);" onclick="otworz_w_nowym_oknie('/przegladaj_nb/szczegoly/${id}','szczegoly',600,400);return false;">${type}</a></p>`
}

const summary = (...values: number[]): string => values.map(value => `<td> ${value} </td>`).join('')

export const absencesPage = layout(`
<table class="center big decorated"><thead><tr><td>Data</td><td>Lekcje</td><td colspan="5">Suma</td></tr></thead>
<tbody>
<tr class="line0"><td class="center bolded" colspan="7">Okres 2</td></tr>
<tr class="line1"><td> 2026-03-02 (pn.) </td><td>${absence(501, 'nb')}<p></p>${absence(502, 'sp')}</td>${summary(1, 1, 0, 0, 0)}</tr>
<tr class="line0"><td>2026-03-01</td><td></td>${summary(0, 0, 0, 0, 0)}</tr>
<tr class="line1"><td class="center bolded" colspan="7"> Okres 1 </td></tr>
<tr class="line0"><td>2025-10-05 (śr.)</td><td>${absence(503, 'u')}</td>${summary(0, 0, 1, 0, 0)}</tr>
<tr class="line1"><td>2025-10-04 (wt.)</td><td>${absence(504, 'zw')}</td>${summary(0, 0, 0, 1, 0)}</tr>
<tr class="line0"><td></td><td>bez daty</td></tr>
</tbody></table>`)

export const singleSemesterAbsencesPage = layout(`
<table class="center big decorated"><tbody>
<tr class="line0"><td class="center bolded" colspan="7">Okres 1</td></tr>
<tr class="line1"><td>2025-10-05</td><td>${absence(510, 'nb')}</td>${summary(1, 0, 0, 0, 0)}</tr>
</tbody></table>`)

export const absenceRows = {
  withCategory: [
    ['Rodzaj', 'nieobecność'],
    ['Kategoria', 'uspr.'],
    ['Data', '2026-03-02 (pn.)'],
    ['Lekcja', 'Fizyka'],
    ['Godzina lekcyjna', '3'],
    ['Nauczyciel', 'Newton Izaak'],
    ['Czy wycieczka', 'Tak'],
    ['Dodał', 'Newton Izaak'],
  ],
  withoutCategory: [
    ['Rodzaj', 'spóźnienie'],
    ['Data', '2026-03-02 (pn.)'],
    ['Lekcja', 'Fizyka'],
    ['Godzina lekcyjna', '4'],
    ['Nauczyciel', 'Newton Izaak'],
    ['Czy wycieczka', 'Nie'],
    ['Dodał', 'Newton Izaak'],
  ],
} satisfies Record<string, [string, string][]>

// --- calendar -----------------------------------------------------------------

export const calendarPage = layout(`
<table class="kalendarz decorated center"><thead><tr><td>Pn</td><td>Wt</td><td>Śr</td></tr></thead><tbody><tr>
<td class="center"><div class="kalendarz-dzien"><div class="kalendarz-numer-dnia">1</div></div></td>
<td class="center"><div class="kalendarz-dzien"><div class="kalendarz-numer-dnia">2</div><table><tbody>
  <tr><td style="background-color:#ff0" title="Nauczyciel: Kowal Jan&lt;br /&gt;Opis: rozdział 1 &amp;amp; 2&lt;br&gt;Data dodania: 2026-01-01" onclick="location.href='/terminarz/szczegoly/7001'"> Nr lekcji: 2<br>Język polski, Sprawdzian<br/>Sala: 12 </td></tr>
  <tr><td onclick="location.href='/terminarz/szczegoly_wolne/7002'">Nieobecność:<br />Nauczyciel: Nowak <b>Zofia</b></td></tr>
</tbody></table></div></td>
<td class="center"><div class="kalendarz-dzien"><div class="kalendarz-numer-dnia">13</div><table><tbody>
  <tr><td title="">Dzień wolny</td></tr>
</tbody></table></div></td>
</tr></tbody></table>`)

export const eventRows: [string, string][] = [
  ['Data', '2026-02-02'],
  ['Nr lekcji', '2'],
  ['Nauczyciel', 'Kowal Jan'],
  ['Rodzaj', 'Sprawdzian'],
  ['Przedmiot', 'Język polski'],
  ['Sala', '12'],
  ['Opis', 'Rozdział 1<br>Rozdział 2 <br /> Strony 5-10'],
  ['Data dodania', '2026-01-01 10:00:00'],
]

export const eventWithoutSubjectRows: [string, string][] = [
  ['Data', '2026-02-13'],
  ['Przedział czasu', '10:00 - 12:00'],
  ['Nauczyciel', 'Nowak Zofia'],
  ['Opis', ''],
  ['Nieznane pole', 'cokolwiek'],
]

export const teacherAbsenceRows: [string, string][] = [
  ['Nauczyciel', 'Nowak Zofia'],
  ['Zakres', '2026-02-02 - 2026-02-04'],
  ['Data dodania', '2026-01-30'],
]

function lesson(subject: string, details: string): string {
  return `<div class="text"><b>${subject}</b><br>${details}</div>`
}

const cell = (content = '&nbsp;'): string => `<td class="line1" id="timetableEntryBox">${content}</td>`

function timetableRow(number: number, hour: string, cells: string[]): string {
  return `<tr class="line1"><td class="center">${number}</td><th class="center">${hour}</th>${cells.join('')}<td class="center">${number}</td></tr>
<tr class="line0"><td></td><th>przerwa ${number}</th><td colspan="7"></td><td></td></tr>`
}

const timetableRows = [
  timetableRow(1, '08:00&nbsp;-&nbsp;08:45', [
    cell(lesson('Język polski', '-&nbsp;Kowal Jan&nbsp;&nbsp;s. 12')),
    cell(`<s>${lesson('Fizyka', '- Newton Izaak s. 7')}</s><div class="plan-lekcji-info">odwołane</div>`),
    cell(`<div class="plan-lekcji-info"> zastępstwo </div><div class="plan-lekcji-info">przesunięcie</div>${lesson('Historia', '- Długosz Jan s. 3 A')}<s>${lesson('Chemia', '- Skłodowska Maria s. 8')}</s>`),
    cell(),
    cell(lesson('Etyka &amp; religia', '- <a href="#">Nowak &amp; Kowal</a>')),
    cell(),
    cell(),
  ]),
  timetableRow(2, ' 08:55 - 09:40 ', [
    cell('<div class="text"><b>Samo wychowanie</b></div>'),
    cell('<div class="text"> </div><div class="plan-lekcji-info">wolne</div>'),
    cell(lesson('WF', 'Bez kreski s. sala gimnastyczna')),
    cell(`${lesson('Grupa 1', '- A B s. 1')}${lesson('Grupa 2', '- C D s. 2')}`),
    cell(),
    cell(lesson('Bez sali', 'Kowal Jan&nbsp;&nbsp;')),
    cell(lesson('Niedziela', '-')),
  ]),
  timetableRow(3, '', [
    cell(lesson('Bez godziny', '- X Y s. 1')),
  ]),
].join('\n')

export const timetablePage = layout(`<form id="tydzien" method="post"></form>
<table class="decorated plan-lekcji"><thead><tr><td>Nr</td><td>Godziny</td><td>Pn</td></tr></thead><tbody>
${timetableRows}
</tbody></table>`)

export const timetableWithoutClassPage = layout(`<table class="decorated"><tbody>${timetableRows}</tbody></table>`)

// --- homework -----------------------------------------------------------------

function homeworkRow(id: number, title: string, status: string, index: number): string {
  return `
<tr class="line${index % 2}"><td> Matematyka </td><td>Nowak Zofia</td><td>${title}</td><td>Praca domowa</td>
<td>2026-01-10</td><td>pt.</td><td>2026-01-17</td><td>pt.</td><td>${status}</td>
<td><input type="button" value="Podgląd" onclick="otworz_w_nowym_oknie('/moje_zadania/podglad/${id}','o2',650,600)"></td></tr>`
}

export const homeworkPage = layout(`
<form id="formFiltrZadania" method="post"><select id="przedmiot" name="przedmiot">
<option value="-1">-- wszystkie --</option><option value="24374" selected> Matematyka </option><option value="24375">Język polski</option>
</select></form>
<table class="decorated myHomeworkTable"><thead><tr><td>Przedmiot</td></tr></thead><tbody>
${homeworkRow(8001, 'Ułamki', ' wykonane ', 0)}${homeworkRow(8002, 'Potęgi &gt; 2', '', 1)}
</tbody></table>`)

export const homeworkRows: [string, string][] = [
  ['Nauczyciel', 'Nowak Zofia'],
  ['Temat', 'Ułamki'],
  ['Rodzaj', 'Praca domowa'],
  ['Data udostępnienia', '2026-01-10'],
  ['Termin wykonania', '2026-01-17'],
  ['Treść', 'Zadanie 1<br>Zadanie 2'],
]

export const initialMessages: Message[] = [
  {
    id: 9001,
    folder: 5,
    user: 'Kowal Jan (Nauczyciel)',
    title: 'Wycieczka & zgoda',
    date: '2026-01-05 12:00:00',
    html: 'Dzień dobry,<br>proszę o <b>zgodę</b>.',
    read: false,
    files: [
      { name: 'zgoda.pdf', path: 'wiadomosci/pobierz_zalacznik/9001/1' },
      { name: 'plan wycieczki.docx', path: 'wiadomosci/pobierz_zalacznik/9001/2' },
    ],
  },
  {
    id: 9002,
    folder: 5,
    user: 'Nowak Zofia',
    title: 'Zebranie',
    date: '2026-01-04 08:30:00',
    html: 'Jutro o 17.',
    read: true,
    files: [],
  },
  {
    id: 9003,
    folder: 6,
    user: 'Dyrektor',
    title: 'Wysłana',
    date: '2026-01-03 09:00:00',
    html: 'Treść',
    read: true,
    files: [],
  },
]

function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export function inboxPage(folder: number, messages: readonly Message[]): string {
  const rows = messages.filter(message => message.folder === folder).map((message, index) => {
    const style = message.read ? '' : ' style="font-weight: bold;"'

    return `<tr class="line${index % 2}"><td><input type="checkbox"></td><td>${message.files.length > 0
      ? '<img src="/assets/img/homework_files_icons/clip.png">'
      : ''}</td><td${style}> <a href="/wiadomosci/1/${folder}/${message.id}/f0">${escapeHtml(message.user)}</a></td>
<td${style}><a href="/wiadomosci/1/${folder}/${message.id}/f0"> ${escapeHtml(message.title)} </a></td><td${style}>${message.date}</td><td></td></tr>`
  })

  return layout(`<table class="container-message"><tbody><tr><td class="message-folders">Foldery</td><td>
<table class="decorated stretch"><thead><tr><td></td></tr></thead><tbody>${rows.join('\n')}</tbody></table></td></tr></tbody></table>`)
}

export function messagePage(message: Message): string {
  const files = message.files.map(({ name, path }) => `<tr><td><img src="/assets/img/filetype_icons/doc.png"> ${name}</td>
<td><img class="" src="/assets/img/homework_files_icons/download.png" onclick='otworz_w_nowym_oknie("${`/${path}`.replaceAll('/', '\\/')}","o2",420,250)'></td></tr>`)
  const user = message.folder === 5
    ? `<tr><td class="medium left"><b>Nadawca</b></td><td class="left">${escapeHtml(message.user)}</td></tr>`
    : ''

  // In sent messages Librus lists each recipient's read state in the last cell.
  return layout(`<table class="stretch container-message"><tbody><tr><td class="message-folders">Foldery</td><td>
<table class="stretch"><tbody><tr><td>Przyciski</td></tr></tbody></table><table class="stretch"><tbody>
${user}<tr><td class="medium left"><b>Temat</b></td><td class="left">${escapeHtml(message.title)}</td></tr>
<tr><td class="medium left"><b>Wysłano</b></td><td class="left">${message.date}</td></tr></tbody></table>
<div class="container-message-content"> ${message.html} </div>
<table><tbody>${files.join('\n')}</tbody></table>
<table class="stretch"><tbody><tr><td class="left">Przeczytano</td><td class="left"> ${message.read ? message.date : 'NIE'} </td></tr></tbody></table>
</td></tr></tbody></table>`)
}

export const confirmationPage = (message: string): string => layout(`<div class="green container"><div class="container-icon"></div> ${message} </div>`)

export function composePage(csrfToken: string, classId: number): string {
  return layout(`<form id="formWiadomosc" method="post" action="/wiadomosci/5"></form>
<script type="text/javascript">
  var csrfTokenValue = "${csrfToken}";
  function pokazGrupy() {
    selectRecipients('nauczyciel', false, 0, 0);
    selectRecipients('rodzic', false, 0, ${classId});
  }
</script>`)
}

export const recipients: Record<string, [number, string][]> = {
  wychowawca: [
    [1001, 'Żółć Ewa'],
  ],
  nauczyciel: [
    [1002, 'Kowal Jan'],
    [1003, 'Nowak Zofia (matematyka)'],
  ],
  bibliotekarz: [],
  sekretariat: [
    [1004, 'Sekretariat'],
  ],
  admin: [
    [1005, 'Administrator'],
  ],
  rodzic: [
    [1006, 'Testowa Anna'],
    [1007, 'Testowy Adam'],
  ],
}

export function recipientsFragment(type: string): string {
  const rows = (recipients[type] ?? []).map(([id, name], index) =>
    `<tr class="line${index % 2}"><td><input type="checkbox" name="DoKogo[]" value="${id}" id="u${id}"></td><td><label for="u${id}"> ${name} </label></td></tr>`)

  return `<table class="message-recipients-detail"><tr><td>Zaznacz</td></tr>${rows.join('')}
<tr class="line1"><td><input name="DoKogo[]" value=""></td><td><label>Bez identyfikatora</label></td></tr>
<tr class="line0"><td><input name="DoKogo[]" value="77"></td><td><label> </label></td></tr></table>`
}

export const announcementsPage = layout(`
<table class="decorated big center printable"><thead><tr><td colspan="2"> Dzień &quot;otwarty&quot; </td></tr></thead><tbody>
<tr class="line0"><th>Dodał</th><td>Dyrektor</td></tr><tr class="line1"><th>Data publikacji</th><td>2026-01-02</td></tr>
<tr class="line0"><th>Treść</th><td>Zapraszamy!<br>Od 10.</td></tr></tbody></table>
<table class="decorated big center printable"><thead><tr><td colspan="2">Ferie</td></tr></thead><tbody>
<tr class="line0"><th>Dodał</th><td>Sekretariat</td></tr><tr class="line1"><th>Data publikacji</th><td>2026-01-01</td></tr>
<tr class="line0"><th>Treść</th><td>Wolne.</td></tr></tbody></table>`)

export const loginPage = `<!DOCTYPE html><html lang="pl"><body><form id="LoginForm" method="post"><input name="login"><input name="pass" type="password"></form></body></html>`
export const noAccessPage = `<!DOCTYPE html><html lang="pl"><body><div id="page"><h2 class="inside">Brak dostępu</h2><p>Zaloguj się ponownie.</p></div></body></html>`

// --- inbox --------------------------------------------------------------------

export interface Message {
  id: number
  folder: number
  user: string
  title: string
  date: string
  html: string
  read: boolean
  files: { name: string, path: string }[]
}
