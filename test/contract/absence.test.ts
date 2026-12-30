import { expect, it } from 'vitest'
import { layout, singleSemesterAbsencesPage } from '../fake-librus/pages.ts'
import { describeContract } from '../setup.ts'

describeContract('absence', (context) => {
  it('getAbsences groups days by semester', async () => {
    const second = [
      {
        date: '2026-03-02 (pn.)',
        table: [
          { type: 'nb', id: 501 },
          null,
          { type: 'sp', id: 502 },
        ],
        info: ['1', '1', '0', '0', '0'],
      },
      {
        date: '2026-03-01',
        table: [],
        info: ['0', '0', '0', '0', '0'],
      },
    ]
    const first = [
      {
        date: '2025-10-05 (śr.)',
        table: [
          { type: 'u', id: 503 },
        ],
        info: ['0', '0', '1', '0', '0'],
      },
      {
        date: '2025-10-04 (wt.)',
        table: [
          { type: 'zw', id: 504 },
        ],
        info: ['0', '0', '0', '1', '0'],
      },
    ]

    await expect(context.client.absence.getAbsences()).resolves.toEqual(
      { 0: first, 1: second },
    )
  })

  it('getAbsences with the first semester only', async () => {
    context.fake.respond('GET /przegladaj_nb/uczen', singleSemesterAbsencesPage)

    await expect(context.client.absence.getAbsences()).resolves.toEqual({
      0: [
        {
          date: '2025-10-05',
          table: [
            { type: 'nb', id: 510 },
          ],
          info: ['1', '0', '0', '0', '0'],
        },
      ],
    })
  })

  it('getAbsences without any data', async () => {
    context.fake.respond('GET /przegladaj_nb/uczen', layout(''))

    await expect(context.client.absence.getAbsences()).resolves.toEqual({})
  })

  it('getAbsence with a category', async () => {
    await expect(context.client.absence.getAbsence(501)).resolves.toEqual({
      type: 'nieobecność',
      category: 'uspr.',
      date: '2026-03-02 (pn.)',
      subject: 'Fizyka',
      lessonHour: '3',
      teacher: 'Newton Izaak',
      trip: true,
      addedBy: 'Newton Izaak',
    })
    expect(context.fake.requests).toHaveLength(1)
  })

  it('getAbsence without a category', async () => {
    await expect(context.client.absence.getAbsence(502)).resolves.toEqual({
      type: 'spóźnienie',
      date: '2026-03-02 (pn.)',
      subject: 'Fizyka',
      lessonHour: '4',
      teacher: 'Newton Izaak',
      trip: false,
      addedBy: 'Newton Izaak',
    })
    expect(context.fake.requests).toHaveLength(1)
  })

  it('getAbsence rejects for an unknown absence', async () => {
    await expect(context.client.absence.getAbsence(999)).rejects.toThrow(TypeError)
  })
})
