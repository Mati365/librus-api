import type { Librus } from '../setup.ts'
import { describe, expect, it } from 'vitest'
import { layout, loginPage } from '../fake-librus/pages.ts'
import { describeContract } from '../setup.ts'

const scenarios: Scenario[] = [
  {
    name: 'getAbsences',
    call: client => client.absence.getAbsences(),
    route: 'GET /przegladaj_nb/uczen',
  },
  {
    name: 'getAbsence',
    call: client => client.absence.getAbsence(1),
    route: 'GET /przegladaj_nb/szczegoly/1',
  },
  {
    name: 'getCalendar',
    call: client => client.calendar.getCalendar(2, 2026),
    route: 'POST /terminarz',
  },
  {
    name: 'getEvent',
    call: client => client.calendar.getEvent(1),
    route: 'GET /terminarz/szczegoly/1',
  },
  {
    name: 'getTeacherAbsence',
    call: client => client.calendar.getEvent(1, true),
    route: 'GET /terminarz/szczegoly_wolne/1',
  },
  {
    name: 'getTimetable',
    call: client => client.calendar.getTimetable(),
    route: 'POST /przegladaj_plan_lekcji',
  },
  {
    name: 'listSubjects',
    call: client => client.homework.listSubjects(),
    route: 'GET /moje_zadania',
  },
  {
    name: 'listHomework',
    call: client => client.homework.listHomework(-1, 'a', 'b'),
    route: 'POST /moje_zadania',
  },
  {
    name: 'getHomework',
    call: client => client.homework.getHomework(1),
    route: 'GET /moje_zadania/podglad/1',
  },
  {
    name: 'listInbox',
    call: client => client.inbox.listInbox(5),
    route: 'GET /wiadomosci/5',
  },
  {
    name: 'getMessage',
    call: client => client.inbox.getMessage(5, 1),
    route: 'GET /wiadomosci/1/5/1',
  },
  {
    name: 'listAnnouncements',
    call: client => client.inbox.listAnnouncements(),
    route: 'GET /ogloszenia',
  },
  {
    name: 'removeMessage',
    call: client => client.inbox.removeMessage(1),
    route: 'POST /wiadomosci',
  },
  {
    name: 'sendMessage',
    call: client => client.inbox.sendMessage([1002, 1003], 'Zażółć', 'a\n"b" & <c>'),
    route: 'POST /wiadomosci/5',
  },
  {
    name: 'getNotifications',
    call: client => client.info.getNotifications(),
    route: 'GET /uczen_index',
  },
  {
    name: 'getLuckyNumber',
    call: client => client.info.getLuckyNumber(),
    route: 'GET /uczen_index',
  },
  {
    name: 'getAccountInfo',
    call: client => client.info.getAccountInfo(),
    route: 'GET /informacja',
  },
  {
    name: 'getGrades',
    call: client => client.info.getGrades(),
    route: 'GET /przegladaj_oceny/uczen',
  },
  {
    name: 'getGrade',
    call: client => client.info.getGrade(1),
    route: 'GET /przegladaj_oceny/szczegoly/1',
  },
  {
    name: 'getPointGrade',
    call: client => client.info.getPointGrade(1),
    route: 'GET /przegladaj_oceny_punktowe/szczegoly/1',
  },
  {
    name: 'listReceivers',
    call: client => client.inbox.listReceivers(3, true),
    route: 'POST /getRecipients',
  },
  {
    name: 'listReceiversForm',
    call: client => client.inbox.listReceivers(),
    route: 'GET /wiadomosci/2/5',
  },
]

const replies: [string, Reply][] = [
  ['an empty body', ''],
  [
    'a page without data',
    layout(''),
  ],
  ['a login page', loginPage],
  [
    'JSON',
    {
      headers: { 'content-type': 'application/json' },
      body: '{"error":"x"}',
    },
  ],
  ['JSON null', 'null'],
  [
    '404',
    { status: 404, body: 'Nie znaleziono' },
  ],
  [
    '503',
    {
      status: 503,
      body: layout('Przerwa'),
    },
  ],
  [
    'a redirect to the login page',
    {
      status: 302,
      headers: { location: '/loguj' },
    },
  ],
  [
    'a redirect without a location',
    { status: 302 },
  ],
]

/** Describe a result, or an error by its name and message. */
async function outcomeOf(call: () => Promise<unknown>): Promise<unknown> {
  try {
    return { result: await call() }
  }
  catch (error) {
    return {
      error: String(error),
    }
  }
}

describeContract('unexpected pages', (context) => {
  describe.each(scenarios)('$name', ({ call, route }) => {
    it.each(replies)('answered with %s', async (_, reply) => {
      context.fake.respond(route, reply)

      expect(await outcomeOf(async () => call(context.client))).toMatchSnapshot()
    })
  })
})

type Reply = Parameters<import('../fake-librus/server.ts').FakeLibrus['respond']>[1]

interface Scenario {
  name: string
  call: (client: Librus) => Promise<unknown>
  route: Parameters<import('../fake-librus/server.ts').FakeLibrus['respond']>[0]
}
