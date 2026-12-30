import type { FakeReply } from './fake-librus/server.ts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routeLibrusTo } from './fake-librus/network.ts'
import { layout, noAccessPage } from './fake-librus/pages.ts'
import { credentials, FakeLibrus } from './fake-librus/server.ts'
import { Librus } from './setup.ts'

const { login, pass } = credentials

describe('expired session', () => {
  let fake: FakeLibrus
  let restoreNetwork: () => void
  let client: Librus

  beforeEach(async () => {
    fake = await new FakeLibrus().start()
    restoreNetwork = routeLibrusTo(fake.port)
    client = Librus.withCredentials(login, pass, { filePollDelay: 0 })
    await client.authorize()
    fake.expireSessions()
    fake.requests.length = 0
  })
  afterEach(async () => {
    restoreNetwork()
    await fake.stop()
  })

  it.each<[string, (client: Librus) => Promise<unknown>, unknown]>([
    [
      'getLuckyNumber',
      client => client.info.getLuckyNumber(),
      17,
    ],
    [
      'removeMessage',
      client => client.inbox.removeMessage(9001),
      'Wiadomość została usunięta',
    ],
    [
      'sendMessage',
      client => client.inbox.sendMessage(1002, 'a', 'b'),
      'Wiadomość została wysłana',
    ],
    [
      'listReceivers',
      client => client.inbox.listReceivers(),
      expect.objectContaining({
        nauczyciel: expect.any(Array),
      }),
    ],
    [
      'getFile',
      async client => (await client.inbox.getFile('wiadomosci/pobierz_zalacznik/9001/1')).destroy().destroyed,
      true,
    ],
  ])('is renewed during %s', async (_, call, expected) => {
    await expect(call(client)).resolves.toEqual(expected)
    expect(fake.loginAttempts).toBe(1)
  })

  it('does not send a message twice', async () => {
    await client.inbox.sendMessage(1002, 'a', 'b')

    expect(fake.sent).toHaveLength(1)
  })

  it('is renewed once for parallel calls', async () => {
    const [grades, inbox, calendar] = await Promise.all([
      client.info.getGrades(),
      client.inbox.listInbox(5),
      client.calendar.getCalendar(),
    ])

    expect(grades).toHaveLength(3)
    expect(inbox).not.toHaveLength(0)
    expect(calendar).not.toHaveLength(0)
    expect(fake.loginAttempts).toBe(1)
  })

  it('is renewed every time it expires', async () => {
    await client.info.getGrades()
    fake.expireSessions()

    await expect(client.info.getGrades()).resolves.toHaveLength(3)
    expect(fake.loginAttempts).toBe(2)
  })

  it('is renewed after authorize with a login and password', async () => {
    client = new Librus()
    await client.authorize(login, pass)
    fake.expireSessions()

    await expect(client.info.getGrades()).resolves.toHaveLength(3)
    expect(fake.loginAttempts).toBe(2)
  })

  it('rejects when signing in again fails', async () => {
    fake.respond('GET /loguj/portalRodzina', { status: 503 })

    await expect(client.info.getGrades()).rejects.toMatchObject({
      response: { status: 503 },
    })
  })

  it('does not sign in on every call to a page without access', async () => {
    fake.respond('GET /przegladaj_oceny/uczen', noAccessPage)

    await expect(client.info.getGrades()).resolves.toEqual([])
    await expect(client.info.getGrades()).resolves.toEqual([])
    expect(fake.loginAttempts).toBe(1)

    // Other pages still renew the session.
    fake.expireSessions()
    await expect(client.info.getLuckyNumber()).resolves.toBe(17)
    expect(fake.loginAttempts).toBe(2)
  })

  it('is not confused with a page which only mentions the lack of access', async () => {
    const reply: FakeReply = {
      body: layout('<p>Brak dostępu do sali</p>'),
    }

    await client.authorize()
    fake.requests.length = 0
    fake.respond('GET /przegladaj_oceny/uczen', reply)

    await expect(client.info.getGrades()).resolves.toEqual([])
    expect(fake.loginAttempts).toBe(0)
  })

  it('tries a page without access again after a day', async () => {
    fake.respond('GET /przegladaj_oceny/uczen', noAccessPage)
    vi.useFakeTimers({
      toFake: ['Date'],
      now: Date.now(),
    })

    try {
      await client.info.getGrades()
      vi.setSystemTime(Date.now() + 25 * 60 * 60 * 1000)
      await client.info.getGrades()
    }
    finally {
      vi.useRealTimers()
    }

    expect(fake.loginAttempts).toBe(2)
  })

  it('does not repeat a wrong password until authorize is called', async () => {
    client = Librus.withCredentials(login, 'wrong')

    await expect(client.info.getGrades()).rejects.toMatchObject({
      response: { status: 403 },
    })
    await expect(client.info.getGrades()).rejects.toMatchObject({
      response: { status: 403 },
    })
    expect(fake.loginAttempts).toBe(1)

    await expect(client.authorize()).rejects.toMatchObject({
      response: { status: 403 },
    })
    expect(fake.loginAttempts).toBe(2)
  })
})
