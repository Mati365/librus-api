import { expect, it } from 'vitest'
import { describeContract } from '../setup.ts'

describeContract('homework', (context) => {
  it('listSubjects', async () => {
    await expect(context.client.homework.listSubjects()).resolves.toEqual([
      { id: -1, name: '-- wszystkie --' },
      { id: 24374, name: 'Matematyka' },
      { id: 24375, name: 'Język polski' },
    ])
  })

  it('listHomework', async () => {
    const common = {
      subject: 'Matematyka',
      user: 'Nowak Zofia',
      type: 'Praca domowa',
      from: '2026-01-10',
      to: '2026-01-17',
    }

    await expect(context.client.homework.listHomework(24374, '2026-01-01', '2026-01-31')).resolves.toEqual([
      {
        id: 8001,
        title: 'Ułamki',
        status: 'wykonane',
        ...common,
      },
      {
        id: 8002,
        title: 'Potęgi > 2',
        status: '',
        ...common,
      },
    ])
    expect(context.fake.requests.at(-1)?.fields).toEqual([
      ['dataOd', '2026-01-01'],
      ['dataDo', '2026-01-31'],
      ['przedmiot', '24374'],
      ['submitFiltr', 'Filtruj'],
    ])
  })

  it('listHomework without filters', async () => {
    await expect(context.client.homework.listHomework()).resolves.toHaveLength(2)
    expect(context.fake.requests.at(-1)?.fields).toEqual([
      ['dataOd', 'undefined'],
      ['dataDo', 'undefined'],
      ['przedmiot', 'undefined'],
      ['submitFiltr', 'Filtruj'],
    ])
  })

  it('getHomework', async () => {
    await expect(context.client.homework.getHomework(8001)).resolves.toEqual({
      user: 'Nowak Zofia',
      title: 'Ułamki',
      type: 'Praca domowa',
      from: '2026-01-10',
      to: '2026-01-17',
      content: 'Zadanie 1\nZadanie 2',
    })
  })

  it('getHomework resolves with 0 for unknown homework', async () => {
    await expect(context.client.homework.getHomework(999)).resolves.toBe(0)
  })
})
