---
name: librus-api
description: Use when writing or debugging code that uses the librus-api npm package, or that reads grades, timetable, messages, absences or homework from the Polish school diary Librus Synergia in Node.js.
---

# librus-api

Unofficial Node.js client which scrapes Librus Synergia. Look up what you need instead of guessing:

- Result types: `node_modules/librus-api/lib/modules/<info|calendar|inbox|absence|homework>/types.d.ts`
- Every method with example output: `node_modules/librus-api/README.md` (in Polish)

## Setup

```js
import Librus from 'librus-api' // ESM only; types: import type { Message } from 'librus-api'

const client = Librus.withCredentials(process.env.LIBRUS_LOGIN, process.env.LIBRUS_PASS)
```

It signs in on the first call. `await client.authorize()` is optional and only speeds that call up. Reuse one client; do not create one per request.

## Methods

All return promises. `?` marks optional arguments.

| Task | Call |
| --- | --- |
| Grades | `info.getGrades()`, point grades: `info.getPointGrades()` |
| Grade details | `info.getGrade(id)`, `info.getPointGrade(id)` |
| Student and account | `info.getAccountInfo()` |
| Unread counters | `info.getNotifications()` |
| Lucky number | `info.getLuckyNumber()` |
| Timetable | `calendar.getTimetable(from?, to?)`, Monday to Sunday as `YYYY-MM-DD` |
| Tests and events | `calendar.getCalendar(month?, year?)`, month is 1-12 |
| Event details | `calendar.getEvent(id)`; teacher absence: `calendar.getEvent(id, true)` |
| Messages | `inbox.listInbox(folder, page?)`: 5 received, 6 sent; one page per call, `[]` after the last one |
| Message with attachments | `inbox.getMessage(folder, id)` |
| Download an attachment | `inbox.getFile(path)`, path from `message.files`, resolves with a Node stream |
| People to write to | `inbox.listReceivers()` |
| Send, remove | `inbox.sendMessage(idOrIds, title, content)`, `inbox.removeMessage(id)` |
| Announcements | `inbox.listAnnouncements()` |
| Absences | `absence.getAbsences()`, `absence.getAbsence(id)` |
| Homework | `homework.listHomework(subjectId, from, to)`, -1 for all subjects |
| Homework details, subjects | `homework.getHomework(id)`, `homework.listSubjects()` |

## Pitfalls

- Missing details resolve with `0`, not an error: check `if (!grade)`. Only `getAbsence` rejects.
- The client signs in again by itself when the session expires. Empty results usually mean that there is no data or the account has no access to the page.
- A wrong password rejects with `error.response.status === 403`. Do not retry it in a loop.
- `getGrades()`: `semester[0]` and `semester[1]` are the semesters; later elements hold grades from further columns. Missing averages are `NaN`; grade values are strings such as `'4+'` or `'np'`.
- `getAbsences()` returns `{ 0: days, 1: days }` by semester; a semester without entries is missing.
- `getCalendar()` returns an array of days, each an array of entries. `id: -1` means no details to fetch.
- `corrected: true` marks a grade replaced by a later one: skip it in averages.
- In a timetable `null` is a free hour. `groups` lists all lessons when the class is split. Show `cancelled` lessons as cancelled.
- Sanitize `message.html` before rendering; `message.content` is plain text.

## Rules

- `sendMessage` and `removeMessage` act on a real school account. Never run them to test code; ask the user first.
- Keep credentials in environment variables, never in code or logs.
- For private use on the user's own account. Avoid frequent polling and mass downloads; cache results.
