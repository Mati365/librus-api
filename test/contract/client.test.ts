import { expect, it } from 'vitest'
import { describeContract, Librus } from '../setup.ts'

describeContract('client', (context) => {
  it('exposes modules, options, cookies and the HTTP client', () => {
    const client = new Librus(['ignored'], { requestTimeout: 5 })

    expect(Object.keys(client)).toEqual(expect.arrayContaining([
      'inbox',
      'homework',
      'absence',
      'calendar',
      'info',
      'cookie',
      'options',
    ]))
    expect(client.options).toEqual({ requestTimeout: 5, filePollAttempts: 10, filePollDelay: 500 })
    expect(context.client.caller.get).toBeTypeOf('function')
  })

  it('starts with the test cookie', async () => {
    const cookies = await new Librus().cookie.getCookies('https://synergia.librus.pl')

    expect(cookies.map(String)).toEqual([
      expect.stringContaining('TestCookie=1'),
    ])
  })

  it.each([
    [undefined, 30_000],
    [1234, 1234],
    ['50', 50],
    [0, 30_000],
    [-5, 30_000],
    ['x', 30_000],
    [10 ** 9, 120_000],
  ])('requestTimeout %s gives a timeout of %s ms', async (requestTimeout, expected) => {
    const client = new Librus(undefined, { requestTimeout: requestTimeout as number })

    await expect.poll(() => client.caller).toBeDefined()

    expect(client.caller.defaults.timeout).toBe(expected)
  })

  it('times out', async () => {
    const client = new Librus(undefined, { requestTimeout: 30 })

    await expect.poll(() => client.caller).toBeDefined()
    context.fake.respond('GET /uczen_index', { hang: true })

    await expect(client.info.getLuckyNumber()).rejects.toMatchObject({ code: 'ECONNABORTED', message: 'timeout of 30ms exceeded' })
  })

  it('rejects pages larger than 10 MiB', async () => {
    context.fake.respond('GET /uczen_index', 'x'.repeat(10 * 1024 * 1024 + 1))

    await expect(context.client.info.getLuckyNumber()).rejects.toThrow('maxContentLength size of 10485760 exceeded')
  })

  it('stores cookies set by redirects, successes and failures and sends them back', async () => {
    const { client, fake } = context

    fake.respond('GET /a', {
      status: 302,
      headers: {
        'location': '/b',
        'set-cookie': ['a=1; Path=/', 'DZIENNIKSID=x; Path=/other'],
      },
    })
    fake.respond('GET /b', {
      status: 302,
      headers: { 'location': 'https://api.librus.pl/c', 'set-cookie': 'b=2; Path=/; Domain=librus.pl' },
    })
    fake.respond('GET api.librus.pl/c', {
      status: 500,
      headers: {
        'set-cookie': ['c=3', 'bad=1; Domain=example.com'],
      },
    })

    await expect(client.caller.get('https://synergia.librus.pl/a')).rejects.toMatchObject({
      response: { status: 500 },
    })
    await client.caller.get('https://synergia.librus.pl/uczen_index', {
      headers: { Cookie: 'a=override; extra=1' },
    })

    const [, second, third, last] = fake.requests.map(({ headers }) => (headers.cookie ?? '').split('; '))

    expect(second).toContain('a=1')
    expect(third).toContain('b=2')
    expect(third).not.toContain('a=1')
    expect(last).toEqual(expect.arrayContaining([
      'a=override',
      'b=2',
      'extra=1',
      'TestCookie=1',
    ]))
    expect(last).not.toContain('c=3')
    await expect(client.cookie.getCookieString('https://api.librus.pl/')).resolves.toMatch(/c=3/)
    await expect(client.cookie.getCookieString('https://synergia.librus.pl/other')).resolves.toMatch(/DZIENNIKSID=x/)
  })

  it('repeats a failed request with current cookies', async () => {
    const { client, fake } = context

    fake.respond('GET /retry', {
      status: 302,
      headers: { location: '/failing' },
    })
    fake.respond('GET /failing', { status: 401 })
    const error = await client.caller.get('https://synergia.librus.pl/retry', {
      headers: { Cookie: 'explicit=1' },
    })
      .catch((error: unknown) => error as { config: object })

    await client.cookie.setCookie('DZIENNIKSID=renewed; Path=/', 'https://synergia.librus.pl')
    await client.caller.request((error as { config: object }).config).catch(() => {})

    expect(fake.requests).toHaveLength(4)

    for (const { headers } of fake.requests.slice(2)) {
      expect(headers.cookie).toContain('DZIENNIKSID=renewed')
      expect(headers.cookie).toContain('explicit=1')
    }
  })

  it('accepts null options', () => {
    expect(new Librus(undefined, null as unknown as undefined).options.filePollAttempts).toBe(10)
  })

  it('passes positions to mapper callbacks', async () => {
    const rows = await context.client._mapper('uczen_index', '#graphic-menu li', (_, element, index, elements) =>
      elements[index] === element && `${index}/${elements.length}`)

    expect(rows).toEqual([
      '0/7',
      '1/7',
      '2/7',
      '3/7',
      '4/7',
      '5/7',
      '6/7',
    ])
  })

  it('mapTableValues without keys returns an empty object', () => {
    const $ = Librus._loadDocument('<table><tr><td>a</td><td>b</td></tr></table>')

    expect(Librus.mapTableValues($('table'), undefined as unknown as string[])).toEqual({})
  })

  it('follows redirects of regular pages', async () => {
    context.fake.respond('GET /informacja', {
      status: 302,
      headers: { location: '/uczen_index' },
    })

    await expect(context.client.info.getAccountInfo()).resolves.toMatchObject({
      student: { class: '' },
    })
  })

  it('keeps the low-level helpers', async () => {
    const { client } = context
    const $ = Librus._loadDocument('<p> Tak </p><table><tbody><tr><th> A </th><td>1</td></tr><tr><th>B</th><td>x<br>y</td></tr></tbody></table>')

    expect($('p').trim()).toBe('Tak')
    expect($('p').makeBoolean()).toBe(true)
    expect(Librus.arrayMapper($, ($, element) => $(element).trim(), 'th, p')).toEqual(['Tak', 'A', 'B'])
    expect(Librus.tableValues($('table'), { A: 'first', B: 'second' })).toEqual({ first: '1', second: 'x\ny' })
    expect(Librus.mapTableValues($('table'), ['a', 'b', 'c'])).toEqual({
      a: '1',
      b: 'x\ny',
      c: undefined,
    })
    await expect(client._mapper('uczen_index', '.luckyNumber b', ($, element) => $(element).trim())).resolves.toEqual(['17'])
    await expect(client._singleMapper('uczen_index', '.luckyNumber b', ($, element) => $(element).trim())).resolves.toBe('17')
    const document = await client._request('get', 'https://synergia.librus.pl/uczen_index')

    expect(document('h2').trim()).toBe('Witaj')
  })
})
