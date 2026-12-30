import { inspect } from 'node:util'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { routeLibrusTo } from './fake-librus/network.ts'
import { credentials, FakeLibrus } from './fake-librus/server.ts'
import { Librus } from './setup.ts'

const { login, pass } = credentials

describe('authorization on the first call', () => {
  let fake: FakeLibrus
  let restoreNetwork: () => void

  beforeEach(async () => {
    fake = await new FakeLibrus().start()
    restoreNetwork = routeLibrusTo(fake.port)
  })
  afterEach(async () => {
    restoreNetwork()
    await fake.stop()
  })

  it('does not contact Librus until it is needed', async () => {
    const client = Librus.withCredentials(login, pass)

    expect(fake.requests).toHaveLength(0)

    await expect(client.info.getLuckyNumber()).resolves.toBe(17)
    expect(fake.loginAttempts).toBe(1)
  })

  it.each<[string, (client: InstanceType<typeof Librus>) => Promise<unknown>]>([
    [
      '_request',
      client => client.homework.listSubjects(),
    ],
    [
      'removeMessage',
      client => client.inbox.removeMessage(9001),
    ],
    [
      'sendMessage',
      client => client.inbox.sendMessage(1002, 'a', 'b'),
    ],
    [
      'listReceivers',
      client => client.inbox.listReceivers(),
    ],
    [
      'getFile',
      client => client.inbox.getFile('wiadomosci/pobierz_zalacznik/9001/1').then(stream => stream.destroy()),
    ],
  ])('covers %s', async (_, call) => {
    await call(Librus.withCredentials(login, pass))
    expect(fake.loginAttempts).toBe(1)
  })

  it('signs in once for parallel and subsequent calls', async () => {
    const client = Librus.withCredentials(login, pass)

    await Promise.all([
      client.info.getGrades(),
      client.inbox.listInbox(5),
      client.calendar.getCalendar(),
    ])
    await client.info.getGrades()

    expect(fake.loginAttempts).toBe(1)
  })

  it('can be sped up by calling authorize without arguments', async () => {
    const client = Librus.withCredentials(login, pass)

    const cookies = await client.authorize()

    expect(cookies.map(({ key }) => key)).toContain('DZIENNIKSID')
    await client.info.getGrades()

    expect(fake.loginAttempts).toBe(1)
  })

  it('joins an authorization which is already in progress', async () => {
    const client = Librus.withCredentials(login, pass)

    await Promise.all([
      client.info.getGrades(),
      client.authorize(),
      client.authorize(),
    ])
    expect(fake.loginAttempts).toBe(1)

    await client.authorize()
    expect(fake.loginAttempts).toBe(2)
  })

  it('does not fall back to the stored account when an explicit one fails', async () => {
    const client = Librus.withCredentials(login, pass)

    await expect(client.authorize('other', 'wrong')).rejects.toMatchObject({
      response: { status: 403 },
    })

    await expect(client.info.getGrades()).resolves.toEqual([])
    expect(fake.loginAttempts).toBe(1)
  })

  it('waits for authorize which has not been awaited', async () => {
    const client = new Librus()

    void client.authorize(login, pass)

    await expect(client.info.getGrades()).resolves.toHaveLength(3)
  })

  it('accepts credentials as a constructor option', async () => {
    const client = new Librus(undefined, { credentials, requestTimeout: 1000 })

    await expect(client.info.getGrades()).resolves.toHaveLength(3)
    expect(client.caller.defaults.timeout).toBe(1000)
  })

  it('rejects calls when signing in fails, and tries again on the next one', async () => {
    const client = Librus.withCredentials(login, pass)

    fake.respond('GET /loguj/portalRodzina', { status: 503 })
    await expect(client.info.getGrades()).rejects.toMatchObject({
      response: { status: 503 },
    })

    restoreNetwork()
    const recovered = await new FakeLibrus().start()
    const restoreRecovered = routeLibrusTo(recovered.port)

    try {
      await expect(client.info.getGrades()).resolves.toHaveLength(3)
    }
    finally {
      restoreRecovered()
      await recovered.stop()
    }
  })

  it('does not sign in when credentials are unknown', async () => {
    const client = new Librus()

    await expect(client.info.getGrades()).resolves.toEqual([])
    expect(fake.loginAttempts).toBe(0)
    await expect(client.authorize()).rejects.toThrow('Librus login and password are required.')
  })

  it('does not reveal the password when the client is logged', () => {
    const client = Librus.withCredentials(login, 'secret-password')

    expect(inspect(client, { depth: 10, showHidden: true })).not.toContain('secret-password')
    expect(JSON.stringify(client.options)).not.toContain('secret-password')
  })
})
