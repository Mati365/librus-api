import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { layout, timetableWithoutClassPage } from '../fake-librus/pages.ts'
import { describeContract } from '../setup.ts'

describeContract('calendar', (context) => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date(2026, 0, 31, 12),
    })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  const requestedFields = () => context.fake.requests.at(-1)?.fields

  it('getCalendar', async () => {
    await expect(context.client.calendar.getCalendar(2, 2026)).resolves.toEqual([
      [
        {
          id: 7001,
          day: '2026-02-02',
          info: 'Nauczyciel: Kowal Jan\nOpis: rozdział 1 & 2\nData dodania: 2026-01-01',
          title: 'Nr lekcji: 2\nJęzyk polski, Sprawdzian\nSala: 12',
        },
        {
          id: 7002,
          day: '2026-02-02',
          info: undefined,
          title: 'Nieobecność:\nNauczyciel: Nowak Zofia',
        },
      ],
      [
        {
          id: -1,
          day: '2026-02-13',
          info: undefined,
          title: 'Dzień wolny',
        },
      ],
    ])
    expect(requestedFields()).toEqual([
      ['miesiac', '2'],
      ['rok', '2026'],
    ])
  })

  it.each([
    [undefined, undefined, '1', '2026'],
    [2, undefined, '2', '2026'],
    [undefined, 2024, '1', '2024'],
    [12, 2025, '12', '2025'],
    [13, 2025, '1', '2025'],
    [0, 0, '1', '2026'],
  ])('getCalendar(%s, %s) asks for month %s of %s', async (month, year, expectedMonth, expectedYear) => {
    await context.client.calendar.getCalendar(month, year)

    expect(requestedFields()).toEqual([
      ['miesiac', expectedMonth],
      ['rok', expectedYear],
    ])
  })

  it('getEvent', async () => {
    await expect(context.client.calendar.getEvent(7001)).resolves.toEqual({
      lesson: 'Język polski',
      date: '2026-02-02',
      lessonNumber: '2',
      teacher: 'Kowal Jan',
      type: 'Sprawdzian',
      subject: 'Język polski',
      room: '12',
      description: 'Rozdział 1\nRozdział 2\nStrony 5-10',
      added: '2026-01-01 10:00:00',
    })
  })

  it('getEvent without a subject and with unknown fields', async () => {
    const event = await context.client.calendar.getEvent(7003)

    expect(event).toEqual({
      lesson: undefined,
      date: '2026-02-13',
      timespan: '10:00 - 12:00',
      teacher: 'Nowak Zofia',
      description: '',
    })
    expect(event).toHaveProperty('lesson')
  })

  it('getEvent of a teacher absence', async () => {
    await expect(context.client.calendar.getEvent(7002, true)).resolves.toEqual({
      teacher: 'Nowak Zofia',
      range: '2026-02-02 - 2026-02-04',
      added: '2026-01-30',
    })
  })

  it('unknown events resolve with 0', async () => {
    await expect(context.client.calendar.getEvent(999)).resolves.toBe(0)
    await expect(context.client.calendar.getEvent(999, true)).resolves.toBe(0)
  })

  const first = '08:00\u00A0-\u00A008:45'
  const second = '08:55 - 09:40'
  const plain = { cancelled: false, flag: null, original: null }
  const timetable = {
    hours: [first, second],
    table: {
      Monday: [
        {
          subject: 'Język polski',
          teacher: 'Kowal Jan',
          room: '12',
          time: first,
          ...plain,
        },
        {
          subject: 'Samo wychowanie',
          teacher: '',
          room: '',
          time: second,
          ...plain,
        },
      ],
      Tuesday: [
        {
          subject: 'Fizyka',
          teacher: 'Newton Izaak',
          room: '7',
          time: first,
          cancelled: true,
          flag: 'odwołane',
          original: null,
        },
        null,
      ],
      Wednesday: [
        {
          subject: 'Historia',
          teacher: 'Długosz Jan',
          room: '3 A',
          time: first,
          cancelled: false,
          flag: 'zastępstwo, przesunięcie',
          original: {
            subject: 'Chemia',
            teacher: 'Skłodowska Maria',
            room: '8',
            time: first,
          },
        },
        {
          subject: 'WF',
          teacher: 'Bez kreski',
          room: 'sala gimnastyczna',
          time: second,
          ...plain,
        },
      ],
      Thursday: [
        null,
        {
          subject: 'Grupa 1',
          teacher: 'A B',
          room: '1',
          time: second,
          ...plain,
          groups: [
            {
              subject: 'Grupa 1',
              teacher: 'A B',
              room: '1',
              time: second,
            },
            {
              subject: 'Grupa 2',
              teacher: 'C D',
              room: '2',
              time: second,
            },
          ],
        },
      ],
      Friday: [
        {
          subject: 'Etyka & religia',
          teacher: 'Nowak & Kowal',
          room: '',
          time: first,
          ...plain,
        },
        null,
      ],
      Saturday: [
        null,
        {
          subject: 'Bez sali',
          teacher: 'Kowal Jan',
          room: '',
          time: second,
          ...plain,
        },
      ],
      Sunday: [
        null,
        {
          subject: 'Niedziela',
          teacher: '',
          room: '',
          time: second,
          ...plain,
        },
      ],
    },
  }

  it('getTimetable', async () => {
    await expect(context.client.calendar.getTimetable('2026-01-05', '2026-01-11')).resolves.toEqual(timetable)
    expect(requestedFields()).toEqual([
      ['tydzien', '2026-01-05_2026-01-11'],
    ])
  })

  it('getTimetable from a table without the usual class', async () => {
    context.fake.respond('POST /przegladaj_plan_lekcji', timetableWithoutClassPage)

    await expect(context.client.calendar.getTimetable()).resolves.toEqual(timetable)
  })

  it('getTimetable without any lessons', async () => {
    context.fake.respond('POST /przegladaj_plan_lekcji', layout('Brak planu'))

    await expect(context.client.calendar.getTimetable()).resolves.toEqual({ hours: [], table: {} })
  })

  it.each([
    [
      'a Saturday',
      new Date(2026, 0, 31, 12),
      '2026-01-26_2026-02-01',
    ],
    [
      'a Sunday',
      new Date(2026, 1, 1, 12),
      '2026-01-26_2026-02-01',
    ],
    [
      'a Monday',
      new Date(2026, 1, 2, 12),
      '2026-02-02_2026-02-08',
    ],
    [
      'the turn of the year',
      new Date(2025, 11, 31, 12),
      '2025-12-29_2026-01-04',
    ],
  ])('getTimetable defaults to the current week on %s', async (_, now, week) => {
    vi.setSystemTime(now)
    await context.client.calendar.getTimetable()
    expect(requestedFields()).toEqual([
      ['tydzien', week],
    ])

    await context.client.calendar.getTimetable('2020-01-01')
    expect(requestedFields()).toEqual([
      ['tydzien', week],
    ])
  })

  it('getTimetable with lessons which swapped places', async () => {
    const label = '<a href="javascript:void(0);" title=""><div class="center plan-lekcji-info">przesunięcie</div></a>'
    const lesson = (subject: string) => `<div class="text"><b>${subject}</b><br/>- Kowal Jan s. 1</div>`

    context.fake.respond('POST /przegladaj_plan_lekcji', layout(`<table class="decorated plan-lekcji"><tbody>
      <tr class="line1"><td>1</td><th>08:00 - 08:45</th>
      <td><s></s>${label}<s>${lesson('Matematyka')}</s>${label}${lesson('Historia')}</td><td>1</td></tr></tbody></table>`))

    const { table } = await context.client.calendar.getTimetable()

    expect(table.Monday).toMatchObject([
      {
        subject: 'Historia',
        cancelled: false,
        flag: 'przesunięcie',
        original: { subject: 'Matematyka' },
      },
    ])
  })
})
