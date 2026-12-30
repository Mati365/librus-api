import { expect, it } from 'vitest'
import { detailsTable, layout, pointGradesPage } from '../fake-librus/pages.ts'
import { describeContract } from '../setup.ts'

describeContract('info', (context) => {
  it('getNotifications reads the counters of the top menu', async () => {
    await expect(context.client.info.getNotifications()).resolves.toEqual({
      grades: 3,
      absence: 12,
      inbox: 1,
      announcements: 0,
      calendar: 4,
      homework: 0,
    })
  })

  it('getNotifications leaves counters undefined when the menu is missing', async () => {
    context.fake.respond('GET /uczen_index', 'nic')

    const notifications = await context.client.info.getNotifications()

    expect(Object.keys(notifications)).toHaveLength(6)
    expect(Object.values(notifications)).toEqual(Array.from({ length: 6 }))
  })

  it('getLuckyNumber', async () => {
    await expect(context.client.info.getLuckyNumber()).resolves.toBe(17)
  })

  it.each([
    [
      'is not announced',
      layout(''),
    ],
    [
      'has no digits',
      layout('<span class="luckyNumber">brak</span>'),
    ],
  ])('getLuckyNumber resolves with 0 when the number %s', async (_, page) => {
    context.fake.respond('GET /uczen_index', page)

    await expect(context.client.info.getLuckyNumber()).resolves.toBe(0)
  })

  it('getAccountInfo', async () => {
    await expect(context.client.info.getAccountInfo()).resolves.toEqual({
      student: {
        nameSurname: 'Jan Testowy',
        class: '7 b',
        index: '14',
        educator: 'Żółć Ewa',
      },
      account: { nameSurname: 'Anna Testowa', login: '1234567r' },
    })
  })

  it('getGrades', async () => {
    const [polish, maths, behaviour, ...rest] = await context.client.info.getGrades()

    expect(rest).toEqual([])
    expect(polish).toEqual({
      name: 'Język polski',
      semester: [
        {
          grades: [
            { id: 101, info: 'Kategoria: Sprawdzian\nData: 2026-10-01 (czw.)\nNauczyciel: Kowal Jan', value: '5' },
            {
              id: 102,
              info: 'Kategoria: Kartkówka\nWaga: 1',
              value: '1',
              corrected: true,
            },
            { id: 103, info: 'Poprawa', value: '4+' },
          ],
          tempAverage: 4.5,
          // Librus uses both 4.75 and 4,75.
          average: 4.75,
        },
        {
          grades: [
            { id: 104, info: '', value: 'np' },
          ],
          tempAverage: Number.NaN,
          average: 3.2,
        },
        { grades: [], tempAverage: 3.2, average: 4.33 },
        { grades: [], tempAverage: Number.NaN, average: Number.NaN },
      ],
      tempAverage: 4.33,
      average: 4.4,
    })
    expect(maths?.name).toBe('Matematyka & logika')
    expect(behaviour?.semester[0]?.grades).toEqual([
      { id: Number.NaN, info: '', value: 'wz' },
      { id: Number.NaN, info: '', value: '' },
    ])
  })

  const fullGrade = {
    grade: '5',
    category: 'Sprawdzian',
    date: '2026-10-01 (czw.)',
    teacher: 'Kowal Jan',
    lesson: 'Język polski',
    multiplier: '3',
    user: 'Kowal Jan',
  }

  it('getGrade with all fields', async () => {
    await expect(context.client.info.getGrade(101)).resolves.toMatchObject(fullGrade)
  })

  it('getGrade without a multiplier', async () => {
    const grade = await context.client.info.getGrade(103)

    expect(grade).toMatchObject({
      grade: '4',
      lesson: 'Matematyka',
      user: 'Nowak Zofia',
      comment: 'ok',
    })
    expect(grade).toHaveProperty('inAverage')
    expect(grade).not.toHaveProperty('multiplier')
  })

  it('getGrade without a multiplier and an average flag', async () => {
    await expect(context.client.info.getGrade(104)).resolves.toEqual({
      grade: '-',
      category: 'Zeszyt',
      date: '2026-10-04',
      teacher: 'Nowak Zofia',
      lesson: 'Matematyka',
      user: 'Nowak Zofia',
      comment: 'brak zeszytu',
    })
  })

  it('getPointGrade', async () => {
    await expect(context.client.info.getPointGrade(201)).resolves.toMatchObject(fullGrade)
    await expect(context.client.info.getPointGrade(204)).resolves.not.toHaveProperty('inAverage')
  })

  it.each([
    ['active', 101, true],
    ['inactive', 102, false],
  ])('reports inAverage of an %s grade', async (_, id, inAverage) => {
    await expect(context.client.info.getGrade(id)).resolves.toMatchObject({
      inAverage,
    })
  })

  it('getGrade keeps lines of the comment', async () => {
    await expect(context.client.info.getGrade(101)).resolves.toMatchObject({
      comment: 'Bardzo dobrze\nTak trzymaj',
    })
  })

  it('details of an unknown grade resolve with 0', async () => {
    await expect(context.client.info.getGrade(999)).resolves.toBe(0)
    await expect(context.client.info.getPointGrade(999)).resolves.toBe(0)
  })

  it('ignores details beyond the known fields', async () => {
    const rows = Array.from({ length: 12 }, (_, index): [string, string] => [`Pole ${index}`, `w${index}`])

    context.fake.respond('GET /przegladaj_oceny/szczegoly/1', detailsTable(rows))

    const grade = await context.client.info.getGrade(1)

    expect(Object.keys(grade)).toHaveLength(9)
  })

  it('rejects with the HTTP error when Librus fails', async () => {
    context.fake.respond('GET /przegladaj_oceny/uczen', { status: 500, body: 'Błąd' })

    await expect(context.client.info.getGrades()).rejects.toMatchObject({
      name: 'AxiosError',
      code: 'ERR_BAD_RESPONSE',
      message: 'Request failed with status code 500',
      response: { status: 500, data: 'Błąd' },
    })
  })

  it('getGrades with descriptive grades without links', async () => {
    const box = '<span class="grade-box tooltip" title="Data: 2026-09-20&lt;br&gt;Nauczyciel: Kowal Jan"><span class="ocena"> 6 </span></span>'

    context.fake.respond('GET /przegladaj_oceny/uczen', layout(`<table class="decorated stretch"></table>
      <table class="decorated stretch"><tbody><tr class="line0"><td></td><td>Plastyka</td><td>${box}</td></tr></tbody></table>`))

    const [subject] = await context.client.info.getGrades()

    expect(subject?.semester[0]?.grades).toEqual([
      { id: Number.NaN, info: 'Data: 2026-09-20\nNauczyciel: Kowal Jan', value: '6' },
    ])
  })

  it('getPointGrades', async () => {
    context.fake.respond('GET /przegladaj_oceny/uczen', pointGradesPage)

    await expect(context.client.info.getPointGrades()).resolves.toEqual([
      {
        name: 'Wychowanie fizyczne',
        semester: [
          {
            grades: [
              { id: 201, info: 'Kategoria: Aktywność (0-100)\nLicz do wyniku: TAK', value: '80' },
            ],
            result: '80%',
          },
          { grades: [], result: null },
        ],
        result: null,
      },
    ])
  })

  it('getPointGrades in a school without them', async () => {
    await expect(context.client.info.getPointGrades()).resolves.toEqual([])
  })
})
