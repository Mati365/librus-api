import { expect, it } from 'vitest'
import { credentials } from '../fake-librus/server.ts'
import { describeContract, Librus } from '../setup.ts'

const LOGIN_FORM = 'https://api.librus.pl/OAuth/Authorization?client_id=46'

describeContract('authorize', (context) => {
  const signIn = (pass = credentials.pass) => new Librus().authorize(credentials.login, pass)

  it('resolves with the Synergia session cookies', async () => {
    const cookies = await signIn()

    expect(cookies.map(({ key }) => key).sort()).toEqual([
      'DZIENNIKSID',
      'SDZIENNIKSID',
      'TestCookie',
      'oauth_state',
    ])
    expect(cookies.find(({ key }) => key === 'DZIENNIKSID')?.value).toMatch(/^synergia-/)
  })

  it('walks through the whole OAuth flow, preserving its state', async () => {
    await signIn()

    expect(context.fake.requests.map(({ method, host, path }) => `${method} ${host}${path.replace(/-\d+$/, '')}`)).toEqual([
      'GET synergia.librus.pl/loguj/portalRodzina',
      'GET api.librus.pl/OAuth/Authorization?client_id=46&response_type=code&scope=mydata&state=state',
      'GET api.librus.pl/OAuth/Authorization?client_id=46',
      'POST api.librus.pl/OAuth/Authorization?client_id=46',
      'GET api.librus.pl/OAuth/Authorization/2FA?client_id=46',
      'GET api.librus.pl/OAuth/Authorization/PerformLogin?client_id=46',
      'GET api.librus.pl/OAuth/Authorization/Grant?client_id=46',
      'GET synergia.librus.pl/loguj/portalRodzina?code=code',
    ])
  })

  it('submits credentials the way the Librus login form does', async () => {
    await signIn()

    const login = context.fake.requests.find(({ method }) => method === 'POST')

    expect(login?.fields).toEqual([
      ['action', 'login'],
      ['login', credentials.login],
      ['pass', credentials.pass],
    ])
    expect(login?.headers).toMatchObject({
      'x-requested-with': 'XMLHttpRequest',
      'referer': LOGIN_FORM,
      'origin': 'https://api.librus.pl',
      'accept': 'application/json, text/javascript, */*; q=0.01',
    })
  })

  it('sends an x-baner built from a random number and the current time', async () => {
    const before = Date.now()

    await signIn()

    const header = String(context.fake.requests.find(({ method }) => method === 'POST')?.headers['x-baner'])
    const [random, timestamp] = header.split('_').map(part =>
      Number([...part].map(character => String.fromCharCode(character.charCodeAt(0) - 20)).join('')))

    expect(random).toBeGreaterThanOrEqual(0)
    expect(random).toBeLessThan(1)
    expect(timestamp).toBeGreaterThanOrEqual(before)
    expect(timestamp).toBeLessThanOrEqual(Date.now())
  })

  it('rejects with the HTTP error on a wrong password', async () => {
    await expect(signIn('wrong')).rejects.toMatchObject({
      name: 'AxiosError',
      message: 'Request failed with status code 403',
      response: {
        status: 403,
        data: { status: 'error' },
      },
    })
  })

  it('accepts the continuation from a Location header', async () => {
    context.fake.respond('POST api.librus.pl/OAuth/Authorization', {
      status: 302,
      headers: { location: '/OAuth/Authorization/Grant' },
    })
    context.fake.respond('GET api.librus.pl/OAuth/Authorization/Grant', 'done')

    await expect(signIn()).resolves.toBeInstanceOf(Array)
  })

  it('rejects when the login response has no continuation', async () => {
    context.fake.respond('POST api.librus.pl/OAuth/Authorization', '{"status":"ok"}')

    await expect(signIn()).rejects.toThrow('Librus login did not provide a continuation URL.')
  })

  it('rejects when Synergia does not redirect to the login form', async () => {
    context.fake.respond('GET /loguj/portalRodzina', 'Przerwa techniczna')

    await expect(signIn()).rejects.toThrow('Librus authorization response had no redirect location.')
  })

  it('rejects endless redirects', async () => {
    context.fake.respond('GET api.librus.pl/OAuth/Authorization/2FA', {
      status: 302,
      headers: { location: '2FA' },
    })

    await expect(signIn()).rejects.toThrow('Librus authorization exceeded the redirect limit.')
    expect(context.fake.requests.filter(({ path }) => path.includes('2FA'))).toHaveLength(10)
  })

  it.each([
    'https://example.com/OAuth/Authorization',
    'http://api.librus.pl/OAuth/Authorization',
    'https://api.librus.pl:8443/OAuth/Authorization',
    'https://user:pass@api.librus.pl/OAuth/Authorization',
    'https://api.librus.pl/OAuth/AuthorizationEvil',
    'https://api.librus.pl.example.com/OAuth/Authorization',
    'https://synergia.librus.pl/loguj/portalRodzina',
  ])('refuses to submit credentials through %s', async (location) => {
    context.fake.respond('GET /loguj/portalRodzina', {
      status: 302,
      headers: { location },
    })

    await expect(signIn()).rejects.toThrow('Unexpected Librus authorization URL.')
    expect(context.fake.loginAttempts).toBe(0)
  })

  it.each([
    'https://example.com/',
    'https://synergia.librus.pl/wyloguj',
  ])('refuses to continue at %s', async (goTo) => {
    context.fake.respond('POST api.librus.pl/OAuth/Authorization', JSON.stringify({ goTo }))

    await expect(signIn()).rejects.toThrow('Unexpected Librus authorization URL.')
  })

  it('serves pages of the signed-in account only after authorize', async () => {
    const anonymous = new Librus()

    await new Promise(resolve => setTimeout(resolve, 50))

    await expect(anonymous.info.getGrades()).resolves.toEqual([])
    await expect(context.client.info.getGrades()).resolves.toHaveLength(3)
  })
})
